// Background service worker
export default chrome.runtime.onInstalled.addListener(() => {
  console.log("Fill Form Extension - Background Service Worker loaded");
});

// Handle keyboard shortcuts
chrome.commands.onCommand.addListener((command) => {
  if (command === "open_side_panel") {
    chrome.windows.getCurrent((w) => {
      chrome.sidePanel.open({ windowId: w.id! });
      console.log("Side panel opened via shortcut");
    });
  }
  if (command === "fill_form") {
    // Send message to content script to fill form
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "fillForm" });
      }
    });
  }
});

// Handle messages from content script and side panel
chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.action === "detectFields") {
    // Forward field detection to side panel
    chrome.runtime.sendMessage({
      action: "fieldsDetected",
      fields: message.fields,
      url: sender.tab?.url
    });
  }
  
  if (message.action === "fillFormFromPanel") {
    // Forward fill request to content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: "fillForm",
          data: message.data
        });
      }
    });
  }
  
  return true;
});