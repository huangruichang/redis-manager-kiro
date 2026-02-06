# Test: Connection Disconnect Protection

## Overview

This document provides detailed test cases to verify that users cannot edit Redis content after disconnecting from the server.

## Test Environment

- Redis server running locally or remotely
- Application running in development mode (`npm run dev`)

## Test Cases

### Test Case 1: Prevent Edit Button Click After Disconnect

**Objective**: Verify that edit buttons are disabled after disconnecting

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select any key to view details
4. Verify all buttons (Edit, Rename, TTL, Delete) are enabled
5. Go back to Connection page
6. Click "Disconnect" button
7. Return to Data Browser

**Expected Result**:
- ✅ All action buttons should be disabled (grayed out)
- ✅ A red "Disconnected" tag should appear in the key viewer header
- ✅ Clicking disabled buttons should have no effect
- ✅ Warning message "Disconnected from Redis server" should be displayed

**Actual Result**: [To be filled during testing]

---

### Test Case 2: Auto-Exit Edit Mode on Disconnect

**Objective**: Verify that edit mode is automatically cancelled when connection is lost

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select a String key
4. Click "Edit" button to enter edit mode
5. Modify the value in the editor
6. **Without saving**, go back to Connection page
7. Click "Disconnect" button
8. Return to Data Browser

**Expected Result**:
- ✅ Edit mode should be automatically cancelled
- ✅ The editor should return to read-only mode
- ✅ Warning message "Connection lost. Edit mode cancelled." should be displayed
- ✅ Unsaved changes should be discarded
- ✅ Save button should not be visible

**Actual Result**: [To be filled during testing]

---

### Test Case 3: Disable Save Button During Edit Mode

**Objective**: Verify that the Save button is disabled if connection is lost during editing

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select a String key
4. Click "Edit" button
5. Modify the value
6. Open a new terminal and stop the Redis server (or disconnect network)
7. Try to click "Save" button

**Expected Result**:
- ✅ Edit mode should be automatically cancelled
- ✅ Warning message should be displayed
- ✅ Changes should not be saved

**Actual Result**: [To be filled during testing]

---

### Test Case 4: Close Rename Modal on Disconnect

**Objective**: Verify that the Rename modal is closed when connection is lost

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select any key
4. Click "Rename" button to open the modal
5. Enter a new key name (don't click OK yet)
6. Go back to Connection page (keep modal open)
7. Click "Disconnect" button
8. Return to Data Browser

**Expected Result**:
- ✅ Rename modal should be automatically closed
- ✅ Warning message "Connection lost. Rename cancelled." should be displayed
- ✅ Key should not be renamed

**Actual Result**: [To be filled during testing]

---

### Test Case 5: Close TTL Modal on Disconnect

**Objective**: Verify that the TTL modal is closed when connection is lost

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select any key
4. Click "TTL" button to open the modal
5. Enter a new TTL value (don't click OK yet)
6. Go back to Connection page (keep modal open)
7. Click "Disconnect" button
8. Return to Data Browser

**Expected Result**:
- ✅ TTL modal should be automatically closed
- ✅ Warning message "Connection lost. TTL update cancelled." should be displayed
- ✅ TTL should not be updated

**Actual Result**: [To be filled during testing]

---

### Test Case 6: Backend Validation

**Objective**: Verify that backend rejects operations when not connected

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select a key
4. Open browser DevTools (F12)
5. Go to Console tab
6. Disconnect from Redis
7. Try to execute a command manually in console:
   ```javascript
   window.electronAPI.dataBrowser.updateKey('test-key', 'new-value', 'string')
   ```

**Expected Result**:
- ✅ Backend should return an error
- ✅ Error message should be: "Not connected to Redis"
- ✅ Operation should not be executed

**Actual Result**: [To be filled during testing]

---

### Test Case 7: Reconnect and Resume Editing

**Objective**: Verify that editing can resume after reconnecting

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select a key
4. Verify buttons are disabled (if disconnected)
5. Go back to Connection page
6. Click "Connect" button
7. Return to Data Browser
8. Try to click "Edit" button

**Expected Result**:
- ✅ All buttons should be enabled after reconnecting
- ✅ "Disconnected" tag should disappear
- ✅ Edit mode should work normally
- ✅ Can save changes successfully

**Actual Result**: [To be filled during testing]

---

### Test Case 8: Multiple Keys Selection

**Objective**: Verify protection works when switching between keys

**Steps**:
1. Connect to a Redis server
2. Navigate to Data Browser
3. Select Key A
4. Click "Edit" button
5. Disconnect from Redis
6. Try to select Key B

**Expected Result**:
- ✅ Edit mode for Key A should be cancelled
- ✅ Key B should be displayed in read-only mode
- ✅ All buttons should be disabled for Key B

**Actual Result**: [To be filled during testing]

---

## Test Summary

| Test Case                    | Status    | Notes |
| ---------------------------- | --------- | ----- |
| 1. Prevent Edit Button Click | ⏳ Pending |       |
| 2. Auto-Exit Edit Mode       | ⏳ Pending |       |
| 3. Disable Save Button       | ⏳ Pending |       |
| 4. Close Rename Modal        | ⏳ Pending |       |
| 5. Close TTL Modal           | ⏳ Pending |       |
| 6. Backend Validation        | ⏳ Pending |       |
| 7. Reconnect and Resume      | ⏳ Pending |       |
| 8. Multiple Keys Selection   | ⏳ Pending |       |

## Known Issues

[To be filled during testing]

## Notes

- All warning messages should be displayed using Ant Design's `message.warning()`
- The "Disconnected" tag should be red and clearly visible
- Disabled buttons should be grayed out and not clickable
- Backend validation is the last line of defense

## Related Files

- `src/renderer/components/KeyViewer/KeyViewer.tsx` - UI protection
- `src/renderer/pages/DataBrowserPage.tsx` - Page-level monitoring
- `src/main/ipc/dataBrowserHandlers.ts` - Backend validation
- `src/renderer/store/connectionStore.ts` - Connection state management
