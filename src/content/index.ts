// Content script for form detection and filling
interface FormField {
  id: string;
  name: string;
  type: string;
  placeholder: string;
  label: string;
  xpath: string;
  fieldKey: string; // standardized key for matching
  ariaLabel?: string;
  className?: string;
  attributes?: Record<string, string>;
}

class FormFiller {
  private fields: FormField[] = [];
  
  constructor() {
    this.init();
  }

  private init() {
    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message) => {
      if (message.action === "fillForm") {
        this.fillDetectedForm(message.data);
      }
      return true;
    });

    // Auto-detect fields when page loads
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => this.detectFormFields(), 1000);
      });
    } else {
      setTimeout(() => this.detectFormFields(), 1000);
    }

    // Also detect when new content is added (for SPAs)
    const observer = new MutationObserver((mutations) => {
      const hasNewForms = mutations.some(mutation => 
        Array.from(mutation.addedNodes).some(node => 
          node.nodeType === Node.ELEMENT_NODE && 
          ((node as Element).tagName === 'FORM' || (node as Element).querySelector('input, textarea, select'))
        )
      );
      
      if (hasNewForms) {
        setTimeout(() => this.detectFormFields(), 500);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  private detectFormFields() {
    const fields: FormField[] = [];
    
    // Find all input, textarea, and select elements
    const formElements = document.querySelectorAll('input, textarea, select');
    
    formElements.forEach((element, index) => {
      const el = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      
      // Skip certain types
      if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button') {
        return;
      }

      // Get element properties
      const id = el.id || `field_${index}`;
      const name = el.name || '';
      const type = el.type || 'text';
      const placeholder = (el as HTMLInputElement).placeholder || '';
      const ariaLabel = el.getAttribute('aria-label') || '';
      const className = el.className || '';
      
      // Collect all attributes for better matching
      const attributes: Record<string, string> = {};
      Array.from(el.attributes).forEach(attr => {
        attributes[attr.name] = attr.value;
      });
      
      // Find associated label
      let label = '';
      if (el.id) {
        const labelEl = document.querySelector(`label[for="${el.id}"]`);
        if (labelEl) {
          label = labelEl.textContent?.trim() || '';
        }
      }
      
      // If no label found, look for nearby text
      if (!label) {
        const parent = el.parentElement;
        if (parent) {
          // Look for label in parent or siblings
          const nearbyLabel = parent.querySelector('label');
          if (nearbyLabel) {
            label = nearbyLabel.textContent?.trim() || '';
          } else {
            // Get text content from parent, excluding input value
            const textNodes: string[] = [];
            parent.childNodes.forEach(node => {
              if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
                textNodes.push(node.textContent.trim());
              }
            });
            label = textNodes.join(' ');
          }
        }
      }

      // Generate XPath
      const xpath = this.getXPath(el);
      
      // Determine field key for matching
      const fieldKey = this.determineFieldKey(id, name, label, placeholder, type, ariaLabel, className, attributes);
      
      if (fieldKey) {
        fields.push({
          id,
          name,
          type,
          placeholder,
          label,
          xpath,
          fieldKey,
          ariaLabel,
          className,
          attributes
        });
      }
    });

    this.fields = fields;
    
    // Send detected fields to background script
    if (fields.length > 0) {
      chrome.runtime.sendMessage({
        action: "detectFields",
        fields: fields
      });
    }
  }

  private getXPath(element: Element): string {
    if (element.id) {
      return `//*[@id="${element.id}"]`;
    }
    
    if (element.getAttribute('name')) {
      return `//*[@name="${element.getAttribute('name')}"]`;
    }
    
    // Generate full XPath
    const parts: string[] = [];
    let currentElement: Element | null = element;
    
    while (currentElement && currentElement.nodeType === Node.ELEMENT_NODE) {
      let tagName = currentElement.tagName.toLowerCase();
      
      if (currentElement.id) {
        parts.unshift(`${tagName}[@id="${currentElement.id}"]`);
        break;
      }
      
      let index = 1;
      let sibling = currentElement.previousElementSibling;
      while (sibling) {
        if (sibling.tagName.toLowerCase() === tagName) {
          index++;
        }
        sibling = sibling.previousElementSibling;
      }
      
      parts.unshift(`${tagName}[${index}]`);
      currentElement = currentElement.parentElement;
    }
    
    return '/' + parts.join('/');
  }

  private determineFieldKey(id: string, name: string, label: string, placeholder: string, type: string, ariaLabel: string, className: string, _attributes: Record<string, string>): string {
    // Combine all text for matching
    const text = `${id} ${name} ${label} ${placeholder} ${ariaLabel} ${className}`.toLowerCase();
    
    // Define field mappings with more comprehensive patterns
    const fieldMappings: Record<string, string[]> = {
      'firstName': ['first', 'fname', 'firstname', 'given', 'forename', 'first_name', 'firstname'],
      'lastName': ['last', 'lname', 'lastname', 'surname', 'family', 'last_name', 'lastname'],
      'fullName': ['full name', 'fullname', 'name', 'your name', 'full_name', 'inputfullname'],
      'email': ['email', 'e-mail', 'mail', 'primary-email', 'inputemail', 'primary_email'],
      'phone': ['phone', 'mobile', 'tel', 'telephone', 'contact', 'phone_number', 'inputphone'],
      'address': ['address', 'street', 'location', 'addr'],
      'city': ['city', 'town'],
      'state': ['state', 'province', 'region'],
      'zipCode': ['zip', 'postal', 'postcode', 'pincode', 'zipcode'],
      'country': ['country', 'nation'],
      'company': ['company', 'organization', 'employer', 'workplace', 'current_company'],
      'jobTitle': ['title', 'position', 'role', 'job title', 'designation', 'job_title', 'current_title'],
      'experience': ['experience', 'years', 'exp', 'work_experience'],
      'skills': ['skill', 'competenc', 'expertise', 'technolog'],
      'resume': ['resume', 'cv', 'curriculum', 'file'],
      'coverLetter': ['cover letter', 'cover', 'letter', 'motivation'],
      'portfolio': ['portfolio', 'website', 'github', 'linkedin', 'linkedin profile', 'question_4185062006'],
      'salary': ['salary', 'compensation', 'pay', 'wage', 'expected_salary'],
      'startDate': ['start date', 'available', 'join', 'availability'],
      'education': ['education', 'degree', 'qualification', 'university', 'college']
    };

    // Check for matches
    for (const [key, keywords] of Object.entries(fieldMappings)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return key;
      }
    }

    // Special handling for specific input types
    if (type === 'email') return 'email';
    if (type === 'tel') return 'phone';
    if (type === 'date') return 'date';

    return '';
  }

  private async fillDetectedForm(data?: Record<string, string>) {
    try {
      // Get stored data if not provided
      if (!data) {
        const result = await chrome.storage.local.get(['formData']);
        data = result.formData || {};
      }

      let filledCount = 0;
      
      for (const field of this.fields) {
        const value = data![field.fieldKey];
        if (value) {
          // Try multiple strategies to find and fill the field
          const success = await this.fillFieldWithMultipleStrategies(field, value);
          if (success) {
            filledCount++;
          }
        }
      }

      // Show success message
      if (filledCount > 0) {
        this.showNotification(`✅ Filled ${filledCount} fields successfully!`);
      } else {
        this.showNotification('⚠️ No matching fields found to fill');
      }

    } catch (error) {
      console.error('Error filling form:', error);
      this.showNotification('❌ Error filling form');
    }
  }

  private async fillFieldWithMultipleStrategies(field: FormField, value: string): Promise<boolean> {
    // Strategy 1: Try XPath first
    let element = this.findElementByXPath(field.xpath);
    if (element && this.fillField(element, value)) {
      return true;
    }

    // Strategy 2: Try by ID
    if (field.id && field.id !== `field_${field.id}`) {
      element = document.getElementById(field.id);
      if (element && this.fillField(element, value)) {
        return true;
      }
    }

    // Strategy 3: Try by name attribute
    if (field.name) {
      const elements = document.querySelectorAll(`[name="${field.name}"]`);
      for (const el of elements) {
        if (this.fillField(el as HTMLElement, value)) {
          return true;
        }
      }
    }

    // Strategy 4: Try by aria-label
    if (field.ariaLabel) {
      const elements = document.querySelectorAll(`[aria-label*="${field.ariaLabel}"]`);
      for (const el of elements) {
        if (this.fillField(el as HTMLElement, value)) {
          return true;
        }
      }
    }

    // Strategy 5: Try by placeholder
    if (field.placeholder) {
      const elements = document.querySelectorAll(`[placeholder*="${field.placeholder}"]`);
      for (const el of elements) {
        if (this.fillField(el as HTMLElement, value)) {
          return true;
        }
      }
    }

    // Strategy 6: Try by label text
    if (field.label) {
      const labels = document.querySelectorAll('label');
      for (const label of labels) {
        if (label.textContent?.toLowerCase().includes(field.label.toLowerCase())) {
          const forId = label.getAttribute('for');
          if (forId) {
            const targetElement = document.getElementById(forId);
            if (targetElement && this.fillField(targetElement, value)) {
              return true;
            }
          }
        }
      }
    }

    // Strategy 7: Try by field key patterns in attributes
    const fieldKey = field.fieldKey;
    const selectors = [
      `[id*="${fieldKey}"]`,
      `[name*="${fieldKey}"]`,
      `[class*="${fieldKey}"]`,
      `[aria-label*="${fieldKey}"]`,
      `[placeholder*="${fieldKey}"]`
    ];

    for (const selector of selectors) {
      try {
        const elements = document.querySelectorAll(selector);
        for (const el of elements) {
          if (this.fillField(el as HTMLElement, value)) {
            return true;
          }
        }
      } catch (e) {
        // Invalid selector, continue
      }
    }

    return false;
  }

  private findElementByXPath(xpath: string): HTMLElement | null {
    try {
      const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
      return result.singleNodeValue as HTMLElement | null;
    } catch (e) {
      return null;
    }
  }

  private fillField(element: HTMLElement, value: string): boolean {
    try {
      const el = element as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      
      // Skip if element is not fillable
      if (el.type === 'hidden' || el.type === 'submit' || el.type === 'button') {
        return false;
      }
      
      // Focus the element
      el.focus();
      
      // Set the value
      if (el.tagName === 'SELECT') {
        const selectEl = el as HTMLSelectElement;
        // Try to find matching option
        for (let i = 0; i < selectEl.options.length; i++) {
          if (selectEl.options[i].text.toLowerCase().includes(value.toLowerCase()) ||
              selectEl.options[i].value.toLowerCase().includes(value.toLowerCase())) {
            selectEl.selectedIndex = i;
            break;
          }
        }
      } else {
        el.value = value;
      }

      // Trigger events to ensure the change is detected
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.dispatchEvent(new Event('blur', { bubbles: true }));
      
      return true;
    } catch (e) {
      return false;
    }
  }

  private showNotification(message: string) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #333;
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-family: Arial, sans-serif;
      font-size: 14px;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      transition: opacity 0.3s ease;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.opacity = '0';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }
}

// Initialize the form filler
export default new FormFiller();