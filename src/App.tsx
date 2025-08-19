import  { useState, useEffect } from 'react';
import { Save, Zap, Settings, Trash2, Eye, EyeOff } from 'lucide-react';

interface FormField {
  id: string;
  name: string;
  type: string;
  placeholder: string;
  label: string;
  xpath: string;
  fieldKey: string;
}

interface StoredData {
  [key: string]: string;
}

function App() {
  const [detectedFields, setDetectedFields] = useState<FormField[]>([]);
  const [formData, setFormData] = useState<StoredData>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [activeTab, setActiveTab] = useState<'fields' | 'data'>('fields');

  useEffect(() => {
    // Load stored data
    loadStoredData();
    
    // Listen for detected fields
    chrome.runtime.onMessage.addListener((message) => {
      if (message.action === 'fieldsDetected') {
        setDetectedFields(message.fields);
        setActiveTab('fields');
      }
    });

    // Request field detection from current tab
    detectCurrentPageFields();
  }, []);

  const loadStoredData = async () => {
    try {
      const result = await chrome.storage.local.get(['formData']);
      if (result.formData) {
        setFormData(result.formData);
      }
    } catch (error) {
      console.error('Error loading stored data:', error);
    }
  };

  const detectCurrentPageFields = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab.id) {
        await chrome.tabs.sendMessage(tab.id, { action: 'detectFields' });
      }
    } catch (error) {
      console.error('Error detecting fields:', error);
    }
  };

  const saveFormData = async () => {
    setIsLoading(true);
    try {
      await chrome.storage.local.set({ formData });
      showNotification('✅ Data saved successfully!');
    } catch (error) {
      console.error('Error saving data:', error);
      showNotification('❌ Error saving data');
    }
    setIsLoading(false);
  };

  const fillCurrentForm = async () => {
    setIsLoading(true);
    try {
      chrome.runtime.sendMessage({
        action: 'fillFormFromPanel',
        data: formData
      });
      showNotification('🚀 Filling form...');
    } catch (error) {
      console.error('Error filling form:', error);
      showNotification('❌ Error filling form');
    }
    setIsLoading(false);
  };

  const clearAllData = async () => {
    if (confirm('Are you sure you want to clear all saved data?')) {
      setFormData({});
      await chrome.storage.local.remove(['formData']);
      showNotification('🗑️ All data cleared');
    }
  };

  const showNotification = (message: string) => {
    // Simple in-app notification
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      background: #333;
      color: white;
      padding: 8px 12px;
      border-radius: 4px;
      font-size: 12px;
      z-index: 1000;
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 2000);
  };

  const updateFormData = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const getFieldDisplayName = (field: FormField): string => {
    if (field.label) return field.label;
    if (field.placeholder) return field.placeholder;
    if (field.name) return field.name;
    return field.id;
  };

  const formatFieldKey = (key: string): string => {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  };

  const getInputType = (fieldKey: string): string => {
    if (fieldKey.toLowerCase().includes('password')) return 'password';
    if (fieldKey.toLowerCase().includes('email')) return 'email';
    if (fieldKey.toLowerCase().includes('phone')) return 'tel';
    if (fieldKey.toLowerCase().includes('date')) return 'date';
    return 'text';
  };

  const renderFieldInput = (field: FormField) => {
    const inputType = getInputType(field.fieldKey);
    const isPassword = inputType === 'password';
    const displayType = isPassword && !showPasswords ? 'password' : 'text';

    return (
      <div key={field.fieldKey} className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          {getFieldDisplayName(field)}
        </label>
        <div className="relative">
          <input
            type={displayType}
            value={formData[field.fieldKey] || ''}
            onChange={(e) => updateFormData(field.fieldKey, e.target.value)}
            placeholder={field.placeholder || `Enter ${formatFieldKey(field.fieldKey)}`}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPasswords(!showPasswords)}
              className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
            >
              {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
        </div>
        <p className="text-xs text-gray-500">
          Field: {field.fieldKey} | Type: {field.type}
        </p>
      </div>
    );
  };

  const renderDataManagement = () => {
    const dataKeys = Object.keys(formData);
    
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">Saved Data</h3>
        
        {dataKeys.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Settings size={48} className="mx-auto mb-4 opacity-50" />
            <p>No data saved yet</p>
            <p className="text-sm">Fill in fields from the Fields tab to save data</p>
          </div>
        ) : (
          <div className="space-y-3">
            {dataKeys.map(key => (
              <div key={key} className="bg-gray-50 p-3 rounded-lg">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium text-sm text-gray-800">
                      {formatFieldKey(key)}
                    </p>
                    <p className="text-xs text-gray-600 mt-1 break-all">
                      {getInputType(key) === 'password' && !showPasswords 
                        ? '••••••••' 
                        : formData[key]}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      const newData = { ...formData };
                      delete newData[key];
                      setFormData(newData);
                    }}
                    className="text-red-500 hover:text-red-700 ml-2"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
            
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setShowPasswords(!showPasswords)}
                className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
              >
                {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPasswords ? 'Hide' : 'Show'} passwords
              </button>
              
              <button
                onClick={clearAllData}
                className="text-sm text-red-600 hover:text-red-800 flex items-center gap-1"
              >
                <Trash2 size={14} />
                Clear All
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4">
        <h1 className="text-lg font-bold">Fill Form</h1>
        <p className="text-blue-100 text-sm">Auto-fill job applications</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('fields')}
          className={`flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'fields'
              ? 'border-blue-500 text-blue-600 bg-blue-50'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Fields ({detectedFields.length})
        </button>
        <button
          onClick={() => setActiveTab('data')}
          className={`flex-1 py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'data'
              ? 'border-blue-500 text-blue-600 bg-blue-50'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Saved Data ({Object.keys(formData).length})
        </button>
      </div>

      {/* Content */}
      <div className="p-4">
        {activeTab === 'fields' ? (
          <div className="space-y-4">
            {detectedFields.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Settings size={48} className="mx-auto mb-4 opacity-50" />
                <p>No form fields detected</p>
                <p className="text-sm">Navigate to a job application page</p>
                <button
                  onClick={detectCurrentPageFields}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Refresh Detection
                </button>
              </div>
            ) : (
              <>
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-green-800 text-sm">
                    ✅ Found {detectedFields.length} form fields
                  </p>
                  <p className="text-green-600 text-xs mt-1">
                    Fill in the data below and save it for future use
                  </p>
                </div>
                
                <div className="space-y-4">
                  {detectedFields.map(field => renderFieldInput(field))}
                </div>
              </>
            )}
          </div>
        ) : (
          renderDataManagement()
        )}
      </div>

      {/* Action Buttons */}
      {(detectedFields.length > 0 || Object.keys(formData).length > 0) && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 space-y-2">
          <button
            onClick={saveFormData}
            disabled={isLoading}
            className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
          >
            <Save size={18} />
            {isLoading ? 'Saving...' : 'Save Data'}
          </button>
          
          <button
            onClick={fillCurrentForm}
            disabled={isLoading || Object.keys(formData).length === 0}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium"
          >
            <Zap size={18} />
            {isLoading ? 'Filling...' : 'Fill Form'}
          </button>
          
          <p className="text-xs text-gray-500 text-center">
            Shortcut: Ctrl+Shift+F (Cmd+Shift+F on Mac)
          </p>
        </div>
      )}
    </div>
  );
}

export default App;