# Autofill AI Chrome Extension

A Chrome extension that intelligently autofills forms using AI-powered backend or local fallback.

## 🚀 Quick Start (Works EVERYWHERE Now!)

### 1. Load the Extension

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `extension/` folder
5. **That's it!** The extension is now ready to work on ANY website

### 2. Use on ANY Form (No Special URLs Needed!)

1. **Go to ANY website with forms** (Google Forms, GitHub, Gmail, etc.)
2. **Click the Autofill AI extension icon** in your toolbar
3. **Watch fields autofill automatically!** ✨

## 🔧 How It Works

### Local Mode (Default - Works Offline)

- Uses built-in demo profile
- No backend required
- Works immediately on any form
- Fields: Name, Email, Phone, Organization, Color, etc.

### Server Mode (Optional - With Backend)

- Connects to your FastAPI backend
- Intelligent field matching
- Learning capabilities
- Better field detection

## 📝 Testing

### Test on Real Websites (Recommended)

- **Google Forms**: Go to any Google Form, click extension icon
- **GitHub**: Sign up page, click extension icon
- **Gmail**: Any form, click extension icon
- **Any website with forms**: Just click the extension icon!

### Test Pages (Optional)

```
chrome-extension://YOUR_EXTENSION_ID/simple-test.html
chrome-extension://YOUR_EXTENSION_ID/test-form.html
```

## 🎯 Features

- **Works Everywhere**: No special URLs needed - works on ANY form page
- **Smart Field Detection**: Automatically detects form fields on any website
- **Visual Feedback**: Green/yellow/blue highlights based on confidence
- **Learning**: Right-click → "Autofill: Learn from page" to teach new fields
- **Fallback**: Always works, even if backend is down
- **Notifications**: Visual feedback for all actions

## 🐛 Troubleshooting

### Extension Not Working?

1. Check extension is loaded in `chrome://extensions/`
2. Verify mode is set to "Local" (default)
3. Check browser console for error messages
4. Try refreshing the page

### Fields Not Detected?

1. Make sure you're on a page with forms
2. Check console for field detection logs
3. Try a different website with forms

### No Autofill?

1. Verify extension mode (Local/Server)
2. Check if fields have proper labels
3. Look at console logs for field matching

## 🔄 Reloading the Extension

After making changes:

1. Go to `chrome://extensions/`
2. Click the refresh icon on your extension
3. Refresh any pages you're testing on

## 📱 Supported Field Types

- Text inputs
- Email fields
- Phone numbers
- Select dropdowns
- Checkboxes/radio buttons
- Textareas

## 🎨 Visual Indicators

- 🟢 **Green outline**: High confidence (≥0.8)
- 🟡 **Yellow outline**: Medium confidence (0.5-0.8)
- 🔵 **Blue outline**: Low confidence (0.3-0.5)
- **No outline**: Confidence too low (<0.3)

## 💡 Pro Tips

1. **It works everywhere now!** No special URLs needed
2. **Just click the extension icon** on any form page
3. **Check the console** for detailed logs
4. **Right-click to learn** new fields from any page
5. **Switch to Server mode** once backend is running

## 🌐 Test on These Sites

- **Google Forms**: `docs.google.com/forms`
- **GitHub**: `github.com/signup`
- **Gmail**: `gmail.com`
- **Any contact form**: Just navigate and click extension icon

---

**The extension now works on ANY website with forms! Just click the icon!** 🎉
