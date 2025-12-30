// Updated Google Apps Script - Version 22 with Profile Delete functionality

function doGet(e) {
  try {
    const params = e.parameter;
    
    // Handle login request
    if (params.action === 'login') {
      const ss = SpreadsheetApp.openById('1JzOzbxSJcpgjSm4WonMnTePZsPz5qRjnaSQfC0d7W58');
      return handleLogin(ss, params);
    }
    
    // Handle email check request
    if (params.action === 'checkEmail') {
      const ss = SpreadsheetApp.openById('1JzOzbxSJcpgjSm4WonMnTePZsPz5qRjnaSQfC0d7W58');
      return checkEmailExists(ss, params.email);
    }
    
    // Handle get user profile request
    if (params.action === 'getUserProfile') {
      const ss = SpreadsheetApp.openById('1JzOzbxSJcpgjSm4WonMnTePZsPz5qRjnaSQfC0d7W58');
      return getUserProfile(ss, params.email);
    }
    
    // Handle get dashboard data request
    if (params.action === 'getDashboardData') {
      const ss = SpreadsheetApp.openById('1JzOzbxSJcpgjSm4WonMnTePZsPz5qRjnaSQfC0d7W58');
      return getDashboardData(ss, params.email);
    }
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: 'Invalid action' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const ss = SpreadsheetApp.openById('1JzOzbxSJcpgjSm4WonMnTePZsPz5qRjnaSQfC0d7W58');
    const formData = JSON.parse(e.postData.contents);
    const formType = formData.formType;
    
    console.log('Received form data:', formData);
    
    // Handle different form types
    switch(formType) {
      case 'UserData':
      case 'signup':
        return handleUserSignup(ss, formData);
        
      case 'Free':
      case 'FreeApplication':
        return handleFreeApplication(ss, formData);
        
      case 'Paid':
      case 'PaidApplication':
        return handlePaidApplication(ss, formData);
        
      case 'Contact':
      case 'ContactUS':
        return handleContactForm(ss, formData);
        
      case 'UpdateProfile':
        return handleUpdateProfile(ss, formData);
        
      case 'DeleteProfile':
        return handleDeleteProfile(ss, formData);
        
      default:
        throw new Error(`Unknown form type: ${formType}`);
    }
    
  } catch (error) {
    console.error('Error in doPost:', error);
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function checkEmailExists(ss, email) {
  try {
    const sheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      return ContentService.createTextOutput(
        JSON.stringify({ exists: false })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    const headers = data[0];
    const emailCol = headers.indexOf('Email');
    
    // Check if email exists
    for (let i = 1; i < data.length; i++) {
      if (data[i][emailCol] === email) {
        return ContentService.createTextOutput(
          JSON.stringify({ exists: true })
        ).setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    return ContentService.createTextOutput(
      JSON.stringify({ exists: false })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ exists: false, error: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleLogin(ss, params) {
  try {
    console.log('LOGIN: Received login request for email:', params.email);
    console.log('LOGIN: Password provided:', params.password);
    
    const sheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const data = sheet.getDataRange().getValues();
    
    if (data.length <= 1) {
      console.log('LOGIN: No users found in sheet');
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'No users found' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    const headers = data[0];
    const emailCol = headers.indexOf('Email');
    const passwordCol = headers.indexOf('Password');
    const firstNameCol = headers.indexOf('First Name');
    const lastNameCol = headers.indexOf('Last Name');
    const googleIdCol = headers.indexOf('Google ID');
    const packageCol = headers.indexOf('Package');
    const loginDateCol = headers.indexOf('Login Date');
    
    console.log('LOGIN: Looking for user with email:', params.email);
    
    // Search for user
    for (let i = 1; i < data.length; i++) {
      if (data[i][emailCol] === params.email) {
        console.log('LOGIN: Found user at row', i + 1);
        console.log('LOGIN: Stored password:', data[i][passwordCol]);
        console.log('LOGIN: Provided password:', params.password);
        
        // Compare passwords (trim whitespace)
        const storedPassword = String(data[i][passwordCol]).trim();
        const providedPassword = String(params.password).trim();
        
        if (storedPassword === providedPassword) {
          console.log('LOGIN: Password match! Login successful');
          
          // Update login date in dd/mm/yy | hh:mm AM/PM format
          if (loginDateCol >= 0) {
            const now = new Date();
            const day = String(now.getDate()).padStart(2, '0');
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = String(now.getFullYear()).slice(-2);
            const hours = now.getHours();
            const minutes = String(now.getMinutes()).padStart(2, '0');
            const ampm = hours >= 12 ? 'PM' : 'AM';
            const displayHours = hours % 12 || 12;
            
            const formattedDateTime = `${day}/${month}/${year} | ${displayHours}:${minutes} ${ampm}`;
            sheet.getRange(i + 1, loginDateCol + 1).setValue(formattedDateTime);
            console.log('LOGIN: Updated login date to:', formattedDateTime);
          }
          
          return ContentService.createTextOutput(
            JSON.stringify({
              success: true,
              user: {
                email: data[i][emailCol],
                firstName: data[i][firstNameCol] || '',
                lastName: data[i][lastNameCol] || '',
                googleId: data[i][googleIdCol] || '',
                package: data[i][packageCol] || 'not selected'
              }
            })
          ).setMimeType(ContentService.MimeType.JSON);
        } else {
          console.log('LOGIN: Password mismatch!');
          console.log('LOGIN: Stored (length:', storedPassword.length, '):', JSON.stringify(storedPassword));
          console.log('LOGIN: Provided (length:', providedPassword.length, '):', JSON.stringify(providedPassword));
        }
      }
    }
    
    console.log('LOGIN: No matching user found or password incorrect');
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: 'Invalid email or password' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    console.error('LOGIN: Error during login:', error);
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleUserSignup(ss, formData) {
  try {
    const sheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const emailCol = headers.indexOf('Email');
    
    // Check if user already exists
    for (let i = 1; i < data.length; i++) {
      if (data[i][emailCol] === formData.email) {
        return ContentService.createTextOutput(
          JSON.stringify({ 
            success: false, 
            message: 'Email already registered. Please login instead.' 
          })
        ).setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    // Create new user row based on UserDataBase format
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = String(now.getFullYear()).slice(-2);
    const hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    
    const formattedDateTime = `${day}/${month}/${year} | ${displayHours}:${minutes} ${ampm}`;
    
    const newRow = createRowFromHeaders(headers, {
      'Login Date': formattedDateTime,
      'First Name': formData.firstName || '',
      'Last Name': formData.lastName || '',
      'Email': formData.email || '',
      'Password': formData.password || '',
      'Google ID': formData.googleId || '',
      'Package': formData.package || 'not selected',
      'WhatsApp No': formData.whatsappNo || '',
      'Current Location': formData.currentLocation || '',
      'Preferred Job Location': formData.preferredLocation || '',
      'Preferred Designation': formData.designation || '',
      'Expected Salary': formData.expectedSalary || '',
      'Part-Time/Full-Time': formData.jobType || '',
      'Attach Resume (Link)': formData.resumeUrl || '',
      'How much Job Send': formData.jobCount || ''
    });
    
    sheet.appendRow(newRow);
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: true, message: 'User created successfully' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleFreeApplication(ss, formData) {
  try {
    // Update user data in UserDataBase sheet with Free application data
    const success = updateUserData(ss, formData, 'Free');
    
    if (!success) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'User not found in database' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    // Add data to Free sheet with timestamp
    const freeSheet = getOrCreateSheet(ss, 'Free', getFreeHeaders());
    
    // Format current date and time as dd/mm/yy | hh:mm AM/PM
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = String(now.getFullYear()).slice(-2);
    const hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    
    const formattedDateTime = `${day}/${month}/${year} | ${displayHours}:${minutes} ${ampm}`;
    
    // Create new row for Free sheet
    const freeHeaders = getFreeHeaders();
    const freeRow = createRowFromHeaders(freeHeaders, {
      'Time For Send': formattedDateTime,
      'Email Id': formData.email || '',
      'Designation': formData.designation || '',
      'Company_Name': '',  // Will be filled when jobs are sent
      'Company_Location': '',  // Will be filled when jobs are sent
      'Apply_Link': '',  // Will be filled when jobs are sent
      'Status': 'Application Submitted'
    });
    
    freeSheet.appendRow(freeRow);
    console.log('FREE: Added application record to Free sheet with timestamp:', formattedDateTime);
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: true, message: 'Free application submitted successfully' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function handlePaidApplication(ss, formData) {
  try {
    // Update user data in UserDataBase sheet with Paid application data
    const success = updateUserData(ss, formData, 'Paid');
    
    if (!success) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'User not found in database' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: true, message: 'Paid application submitted successfully' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleContactForm(ss, formData) {
  try {
    const sheet = getOrCreateSheet(ss, 'Contact US', getContactHeaders());
    const headers = getContactHeaders();
    
    const newRow = createRowFromHeaders(headers, {
      'Name': formData.name || '',
      'Email': formData.email || '',
      'Message': formData.message || ''
    });
    
    sheet.appendRow(newRow);
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: true, message: 'Contact form submitted successfully' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleUpdateProfile(ss, formData) {
  try {
    const userSheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const userData = userSheet.getDataRange().getValues();
    
    if (userData.length <= 1) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'No user data found' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    const headers = userData[0];
    const emailCol = headers.indexOf('Email');
    
    console.log('UPDATE PROFILE: Received data:', formData);
    
    // Handle resume upload if provided
    let resumeUrl = '';
    if (formData.resumeBase64 && formData.resumeFileName) {
      try {
        resumeUrl = uploadResumeToDrive({
          firstName: formData.fullName ? formData.fullName.split(' ')[0] : 'User',
          lastName: formData.fullName ? formData.fullName.split(' ').slice(1).join(' ') : '',
          resumeFile: formData.resumeBase64,
          resumeFileName: formData.resumeFileName
        });
        console.log('UPDATE PROFILE: Resume uploaded:', resumeUrl);
      } catch (error) {
        console.error('UPDATE PROFILE: Error uploading resume:', error);
      }
    }
    
    // Find user and update their profile data
    for (let i = 1; i < userData.length; i++) {
      if (userData[i][emailCol] === formData.email) {
        console.log('UPDATE PROFILE: Found user at row', i + 1);
        
        // Update First Name and Last Name from fullName
        if (formData.fullName) {
          const nameParts = formData.fullName.trim().split(' ');
          const firstName = nameParts[0] || '';
          const lastName = nameParts.slice(1).join(' ') || '';
          
          const firstNameCol = headers.indexOf('First Name');
          const lastNameCol = headers.indexOf('Last Name');
          
          if (firstNameCol >= 0) {
            userSheet.getRange(i + 1, firstNameCol + 1).setValue(firstName);
            console.log('UPDATE PROFILE: Updated First Name to', firstName);
          }
          if (lastNameCol >= 0) {
            userSheet.getRange(i + 1, lastNameCol + 1).setValue(lastName);
            console.log('UPDATE PROFILE: Updated Last Name to', lastName);
          }
        }
        
        // Update Package/Mode
        if (formData.mode) {
          const packageCol = headers.indexOf('Package');
          if (packageCol >= 0) {
            userSheet.getRange(i + 1, packageCol + 1).setValue(formData.mode);
            console.log('UPDATE PROFILE: Updated Package to', formData.mode);
          }
        }
        
        // Update WhatsApp No
        if (formData.whatsapp) {
          const whatsappCol = headers.indexOf('WhatsApp No');
          if (whatsappCol >= 0) {
            userSheet.getRange(i + 1, whatsappCol + 1).setValue(formData.whatsapp);
            console.log('UPDATE PROFILE: Updated WhatsApp to', formData.whatsapp);
          }
        }
        
        // Update Current Location
        if (formData.currentLocation) {
          const currentLocCol = headers.indexOf('Current Location');
          if (currentLocCol >= 0) {
            userSheet.getRange(i + 1, currentLocCol + 1).setValue(formData.currentLocation);
            console.log('UPDATE PROFILE: Updated Current Location to', formData.currentLocation);
          }
        }
        
        // Update Preferred Job Location
        if (formData.preferredLocation) {
          const prefLocCol = headers.indexOf('Preferred Job Location');
          if (prefLocCol >= 0) {
            userSheet.getRange(i + 1, prefLocCol + 1).setValue(formData.preferredLocation);
            console.log('UPDATE PROFILE: Updated Preferred Location to', formData.preferredLocation);
          }
        }
        
        // Update Preferred Designation
        if (formData.designation) {
          const designationCol = headers.indexOf('Preferred Designation');
          if (designationCol >= 0) {
            userSheet.getRange(i + 1, designationCol + 1).setValue(formData.designation);
            console.log('UPDATE PROFILE: Updated Designation to', formData.designation);
          }
        }
        
        // Update Expected Salary
        if (formData.salary) {
          const salaryCol = headers.indexOf('Expected Salary');
          if (salaryCol >= 0) {
            userSheet.getRange(i + 1, salaryCol + 1).setValue(formData.salary);
            console.log('UPDATE PROFILE: Updated Salary to', formData.salary);
          }
        }
        
        // Update Resume URL
        if (resumeUrl || formData.resumeUrl) {
          const resumeCol = headers.indexOf('Attach Resume (Link)');
          if (resumeCol >= 0) {
            const finalResumeUrl = resumeUrl || formData.resumeUrl;
            userSheet.getRange(i + 1, resumeCol + 1).setValue(finalResumeUrl);
            console.log('UPDATE PROFILE: Updated Resume URL to', finalResumeUrl);
          }
        }
        
        // Update Login Date to show last profile update
        const loginDateCol = headers.indexOf('Login Date');
        if (loginDateCol >= 0) {
          const now = new Date();
          const day = String(now.getDate()).padStart(2, '0');
          const month = String(now.getMonth() + 1).padStart(2, '0');
          const year = String(now.getFullYear()).slice(-2);
          const hours = now.getHours();
          const minutes = String(now.getMinutes()).padStart(2, '0');
          const ampm = hours >= 12 ? 'PM' : 'AM';
          const displayHours = hours % 12 || 12;
          
          const formattedDateTime = `${day}/${month}/${year} | ${displayHours}:${minutes} ${ampm}`;
          userSheet.getRange(i + 1, loginDateCol + 1).setValue(formattedDateTime);
          console.log('UPDATE PROFILE: Updated Login Date to', formattedDateTime);
        }
        
        console.log('UPDATE PROFILE: Successfully updated profile for', formData.email);
        return ContentService.createTextOutput(
          JSON.stringify({ success: true, message: 'Profile updated successfully' })
        ).setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: 'User not found in database' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    console.error('UPDATE PROFILE: Error updating profile:', error);
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function handleDeleteProfile(ss, formData) {
  try {
    const userSheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const trashSheet = getOrCreateSheet(ss, 'Trash', getTrashHeaders());
    const userData = userSheet.getDataRange().getValues();
    
    if (userData.length <= 1) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'No user data found' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    const headers = userData[0];
    const emailCol = headers.indexOf('Email');
    
    console.log('DELETE PROFILE: Received delete request for:', formData.email);
    
    // Find user and move to trash
    for (let i = 1; i < userData.length; i++) {
      if (userData[i][emailCol] === formData.email) {
        console.log('DELETE PROFILE: Found user at row', i + 1);
        
        // Add deletion timestamp and reason to the user data
        const now = new Date();
        const day = String(now.getDate()).padStart(2, '0');
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const year = String(now.getFullYear()).slice(-2);
        const hours = now.getHours();
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        
        const deletionDateTime = `${day}/${month}/${year} | ${displayHours}:${minutes} ${ampm}`;
        
        // Prepare trash row with all original data plus deletion info
        const trashHeaders = getTrashHeaders();
        const trashRow = createRowFromHeaders(trashHeaders, {
          'Deletion Date': deletionDateTime,
          'Deletion Reason': formData.reason || 'User requested profile deletion',
          'Original Login Date': userData[i][headers.indexOf('Login Date')] || '',
          'First Name': userData[i][headers.indexOf('First Name')] || '',
          'Last Name': userData[i][headers.indexOf('Last Name')] || '',
          'Email': userData[i][headers.indexOf('Email')] || '',
          'Password': userData[i][headers.indexOf('Password')] || '',
          'Google ID': userData[i][headers.indexOf('Google ID')] || '',
          'Package': userData[i][headers.indexOf('Package')] || '',
          'WhatsApp No': userData[i][headers.indexOf('WhatsApp No')] || '',
          'Current Location': userData[i][headers.indexOf('Current Location')] || '',
          'Preferred Job Location': userData[i][headers.indexOf('Preferred Job Location')] || '',
          'Preferred Designation': userData[i][headers.indexOf('Preferred Designation')] || '',
          'Expected Salary': userData[i][headers.indexOf('Expected Salary')] || '',
          'Part-Time/Full-Time': userData[i][headers.indexOf('Part-Time/Full-Time')] || '',
          'Attach Resume (Link)': userData[i][headers.indexOf('Attach Resume (Link)')] || '',
          'How much Job Send': userData[i][headers.indexOf('How much Job Send')] || ''
        });
        
        // Add to trash sheet
        trashSheet.appendRow(trashRow);
        console.log('DELETE PROFILE: Moved user data to Trash sheet');
        
        // Delete from UserDataBase sheet
        userSheet.deleteRow(i + 1);
        console.log('DELETE PROFILE: Deleted user from UserDataBase sheet');
        
        return ContentService.createTextOutput(
          JSON.stringify({ success: true, message: 'Profile deleted successfully and moved to trash' })
        ).setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: 'User not found in database' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    console.error('DELETE PROFILE: Error deleting profile:', error);
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function getUserProfile(ss, email) {
  try {
    const userSheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const userData = userSheet.getDataRange().getValues();
    
    if (userData.length <= 1) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'No user data found' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    const headers = userData[0];
    const emailCol = headers.indexOf('Email');
    
    // Find user in UserDataBase
    for (let i = 1; i < userData.length; i++) {
      if (userData[i][emailCol] === email) {
        const profile = {
          email: userData[i][headers.indexOf('Email')] || '',
          firstName: userData[i][headers.indexOf('First Name')] || '',
          lastName: userData[i][headers.indexOf('Last Name')] || '',
          package: userData[i][headers.indexOf('Package')] || 'not selected',
          whatsappNo: userData[i][headers.indexOf('WhatsApp No')] || '',
          currentLocation: userData[i][headers.indexOf('Current Location')] || '',
          preferredLocation: userData[i][headers.indexOf('Preferred Job Location')] || '',
          designation: userData[i][headers.indexOf('Preferred Designation')] || '',
          expectedSalary: userData[i][headers.indexOf('Expected Salary')] || '',
          jobType: userData[i][headers.indexOf('Part-Time/Full-Time')] || '',
          resumeUrl: userData[i][headers.indexOf('Attach Resume (Link)')] || '',
          jobCount: userData[i][headers.indexOf('How much Job Send')] || ''
        };
        
        return ContentService.createTextOutput(
          JSON.stringify({ success: true, profile: profile })
        ).setMimeType(ContentService.MimeType.JSON);
      }
    }
    
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: 'User not found' })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function getDashboardData(ss, email) {
  try {
    // Get user profile information first
    const userSheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const userData = userSheet.getDataRange().getValues();
    
    if (userData.length <= 1) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'No user data found' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    const userHeaders = userData[0];
    const emailCol = userHeaders.indexOf('Email');
    
    let userProfile = null;
    
    // Find user and get their complete profile
    for (let i = 1; i < userData.length; i++) {
      if (userData[i][emailCol] === email) {
        userProfile = {
          signupDate: userData[i][userHeaders.indexOf('Login Date')] || '',
          firstName: userData[i][userHeaders.indexOf('First Name')] || '',
          lastName: userData[i][userHeaders.indexOf('Last Name')] || '',
          email: userData[i][userHeaders.indexOf('Email')] || '',
          currentMode: userData[i][userHeaders.indexOf('Package')] || 'not selected',
          whatsappNo: userData[i][userHeaders.indexOf('WhatsApp No')] || '',
          currentLocation: userData[i][userHeaders.indexOf('Current Location')] || '',
          preferredLocation: userData[i][userHeaders.indexOf('Preferred Job Location')] || '',
          designation: userData[i][userHeaders.indexOf('Preferred Designation')] || '',
          expectedSalary: userData[i][userHeaders.indexOf('Expected Salary')] || '',
          jobType: userData[i][userHeaders.indexOf('Part-Time/Full-Time')] || '',
          resumeUrl: userData[i][userHeaders.indexOf('Attach Resume (Link)')] || '',
          jobCount: userData[i][userHeaders.indexOf('How much Job Send')] || ''
        };
        break;
      }
    }
    
    if (!userProfile) {
      return ContentService.createTextOutput(
        JSON.stringify({ success: false, message: 'User not found' })
      ).setMimeType(ContentService.MimeType.JSON);
    }
    
    // Get data from BOTH Free and Paid sheets to show complete history
    const freeSheet = getOrCreateSheet(ss, 'Free', getFreeHeaders());
    const paidSheet = getOrCreateSheet(ss, 'Paid', getPaidHeaders());
    
    const allApplications = [];
    
    // Get Free applications
    const freeData = freeSheet.getDataRange().getValues();
    if (freeData.length > 1) {
      const freeHeaders = freeData[0];
      const freeEmailCol = freeHeaders.indexOf('Email Id');
      
      for (let i = 1; i < freeData.length; i++) {
        if (freeData[i][freeEmailCol] === email) {
          const jobData = { mode: 'Free' };
          for (let j = 0; j < freeHeaders.length; j++) {
            jobData[freeHeaders[j]] = freeData[i][j] || '';
          }
          allApplications.push(jobData);
        }
      }
    }
    
    // Get Paid applications
    const paidData = paidSheet.getDataRange().getValues();
    if (paidData.length > 1) {
      const paidHeaders = paidData[0];
      const paidEmailCol = paidHeaders.indexOf('Email Id');
      
      for (let i = 1; i < paidData.length; i++) {
        if (paidData[i][paidEmailCol] === email) {
          const jobData = { mode: 'Paid' };
          for (let j = 0; j < paidHeaders.length; j++) {
            jobData[paidHeaders[j]] = paidData[i][j] || '';
          }
          allApplications.push(jobData);
        }
      }
    }
    
    // Sort applications by date if Time For Send exists
    allApplications.sort((a, b) => {
      const timeA = a['Time For Send'] || '';
      const timeB = b['Time For Send'] || '';
      if (timeA && timeB) {
        try {
          // Parse dd/mm/yy | hh:mm AM/PM format
          const parseDateTime = (dateStr) => {
            const [datePart, timePart] = dateStr.split('|').map(s => s.trim());
            const [day, month, year] = datePart.split('/');
            const [time, period] = timePart.split(' ');
            const [hours, minutes] = time.split(':');
            
            let hour24 = parseInt(hours);
            if (period === 'PM' && hour24 !== 12) hour24 += 12;
            if (period === 'AM' && hour24 === 12) hour24 = 0;
            
            return new Date(2000 + parseInt(year), parseInt(month) - 1, parseInt(day), hour24, parseInt(minutes));
          };
          
          return parseDateTime(timeB) - parseDateTime(timeA); // Newest first
        } catch (e) {
          return 0;
        }
      }
      return 0;
    });
    
    // Calculate statistics
    const freeApplications = allApplications.filter(app => app.mode === 'Free');
    const paidApplications = allApplications.filter(app => app.mode === 'Paid');
    
    const stats = {
      totalApplications: allApplications.length,
      freeApplications: freeApplications.length,
      paidApplications: paidApplications.length,
      currentMode: userProfile.currentMode,
      hasUsedBothModes: freeApplications.length > 0 && paidApplications.length > 0
    };
    
    return ContentService.createTextOutput(
      JSON.stringify({ 
        success: true, 
        applications: allApplications,
        profile: userProfile,
        stats: stats,
        mode: userProfile.currentMode,
        count: allApplications.length,
        message: allApplications.length > 0 ? 
          `Found ${allApplications.length} total applications (${freeApplications.length} Free, ${paidApplications.length} Paid)` : 
          'No job applications found'
      })
    ).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return ContentService.createTextOutput(
      JSON.stringify({ success: false, message: error.toString() })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

// Helper functions to define sheet headers based on your screenshots

function getUserDataBaseHeaders() {
  return [
    'Login Date',
    'First Name', 
    'Last Name',
    'Email',
    'Password',
    'Google ID',
    'Package',
    'WhatsApp No',
    'Current Location',
    'Preferred Job Location',
    'Preferred Designation',
    'Expected Salary',
    'Part-Time/Full-Time',
    'Attach Resume (Link)',
    'How much Job Send'
  ];
}

function getFreeHeaders() {
  return [
    'Time For Send',
    'Email Id',
    'Designation',
    'Company_Name',
    'Company_Location',
    'Apply_Link',
    'Status'
  ];
}

function getPaidHeaders() {
  return [
    'Email Id',
    'Designation',
    'Company_Name',
    'Company_Location',
    'Company_Mail',
    'Status'
  ];
}

function getContactHeaders() {
  return [
    'Name',
    'Email',
    'Message'
  ];
}

function getTrashHeaders() {
  return [
    'Deletion Date',
    'Deletion Reason',
    'Original Login Date',
    'First Name', 
    'Last Name',
    'Email',
    'Password',
    'Google ID',
    'Package',
    'WhatsApp No',
    'Current Location',
    'Preferred Job Location',
    'Preferred Designation',
    'Expected Salary',
    'Part-Time/Full-Time',
    'Attach Resume (Link)',
    'How much Job Send'
  ];
}

// Helper function to get or create a sheet with proper headers
function getOrCreateSheet(ss, sheetName, headers) {
  let sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    // Create new sheet
    sheet = ss.insertSheet(sheetName);
    
    // Add headers
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    
    // Format header row
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground('#4A90E2');
    headerRange.setFontColor('#FFFFFF');
    headerRange.setFontWeight('bold');
    
    console.log(`Created new sheet: ${sheetName}`);
  } else {
    // Check if headers exist, if not add them
    const existingData = sheet.getDataRange().getValues();
    if (existingData.length === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      
      // Format header row
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#4A90E2');
      headerRange.setFontColor('#FFFFFF');
      headerRange.setFontWeight('bold');
    }
  }
  
  return sheet;
}

// Helper function to create a row from headers and data
function createRowFromHeaders(headers, data) {
  const row = [];
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i];
    row.push(data[header] || '');
  }
  return row;
}

// Helper function to update user package in UserDataBase
function updateUserPackage(ss, email, packageType) {
  try {
    const userSheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const userData = userSheet.getDataRange().getValues();
    
    if (userData.length <= 1) return false;
    
    const headers = userData[0];
    const emailCol = headers.indexOf('Email');
    const packageCol = headers.indexOf('Package');
    
    // Find user and update package
    for (let i = 1; i < userData.length; i++) {
      if (userData[i][emailCol] === email) {
        userSheet.getRange(i + 1, packageCol + 1).setValue(packageType);
        console.log(`Updated package for ${email} to ${packageType}`);
        return true;
      }
    }
    
    return false;
  } catch (error) {
    console.error('Error updating user package:', error);
    return false;
  }
}

// SIMPLIFIED updateUserData function - direct field updates
function updateUserData(ss, formData, packageType) {
  try {
    const userSheet = getOrCreateSheet(ss, 'UserDataBase', getUserDataBaseHeaders());
    const userData = userSheet.getDataRange().getValues();
    
    if (userData.length <= 1) return false;
    
    const headers = userData[0];
    const emailCol = headers.indexOf('Email');
    
    console.log('SIMPLE DEBUG: Received jobType:', formData.jobType);
    
    // Handle resume upload if provided
    let resumeUrl = '';
    if (formData.resumeBase64 && formData.resumeFileName) {
      try {
        resumeUrl = uploadResumeToDrive({
          firstName: formData.firstName || userData[userData.findIndex(row => row[emailCol] === formData.email)][headers.indexOf('First Name')] || 'User',
          lastName: formData.lastName || userData[userData.findIndex(row => row[emailCol] === formData.email)][headers.indexOf('Last Name')] || '',
          resumeFile: formData.resumeBase64,
          resumeFileName: formData.resumeFileName
        });
      } catch (error) {
        console.error('Error uploading resume:', error);
      }
    }
    
    // Find user and update all their data
    for (let i = 1; i < userData.length; i++) {
      if (userData[i][emailCol] === formData.email) {
        
        // Update Package
        const packageCol = headers.indexOf('Package');
        if (packageCol >= 0) {
          userSheet.getRange(i + 1, packageCol + 1).setValue(packageType);
          console.log(`SIMPLE: Updated Package to ${packageType}`);
        }
        
        // Update WhatsApp No
        if (formData.whatsappNo) {
          const whatsappCol = headers.indexOf('WhatsApp No');
          if (whatsappCol >= 0) {
            userSheet.getRange(i + 1, whatsappCol + 1).setValue(formData.whatsappNo);
            console.log(`SIMPLE: Updated WhatsApp to ${formData.whatsappNo}`);
          }
        }
        
        // Update Current Location
        if (formData.currentLocation) {
          const currentLocCol = headers.indexOf('Current Location');
          if (currentLocCol >= 0) {
            userSheet.getRange(i + 1, currentLocCol + 1).setValue(formData.currentLocation);
            console.log(`SIMPLE: Updated Current Location to ${formData.currentLocation}`);
          }
        }
        
        // Update Preferred Job Location
        if (formData.preferredLocation) {
          const prefLocCol = headers.indexOf('Preferred Job Location');
          if (prefLocCol >= 0) {
            userSheet.getRange(i + 1, prefLocCol + 1).setValue(formData.preferredLocation);
            console.log(`SIMPLE: Updated Preferred Location to ${formData.preferredLocation}`);
          }
        }
        
        // Update Preferred Designation
        if (formData.designation) {
          const designationCol = headers.indexOf('Preferred Designation');
          if (designationCol >= 0) {
            userSheet.getRange(i + 1, designationCol + 1).setValue(formData.designation);
            console.log(`SIMPLE: Updated Designation to ${formData.designation}`);
          }
        }
        
        // Update Expected Salary
        if (formData.expectedSalary) {
          const salaryCol = headers.indexOf('Expected Salary');
          if (salaryCol >= 0) {
            userSheet.getRange(i + 1, salaryCol + 1).setValue(formData.expectedSalary);
            console.log(`SIMPLE: Updated Salary to ${formData.expectedSalary}`);
          }
        }
        
        // Update Part-Time/Full-Time - CRITICAL FIX
        if (formData.jobType) {
          const jobTypeCol = headers.indexOf('Part Time/Full Time');
          console.log(`SIMPLE DEBUG: jobType column index: ${jobTypeCol}`);
          console.log(`SIMPLE DEBUG: jobType value to set: "${formData.jobType}"`);
          if (jobTypeCol >= 0) {
            userSheet.getRange(i + 1, jobTypeCol + 1).setValue(formData.jobType);
            console.log(`SIMPLE: Updated Part-Time/Full-Time to "${formData.jobType}"`);
          } else {
            console.log('SIMPLE ERROR: Part-Time/Full-Time column not found!');
          }
        }
        
        // Update Resume URL
        if (resumeUrl || formData.resumeUrl) {
          const resumeCol = headers.indexOf('Attach Resume (Link)');
          if (resumeCol >= 0) {
            const finalResumeUrl = resumeUrl || formData.resumeUrl;
            userSheet.getRange(i + 1, resumeCol + 1).setValue(finalResumeUrl);
            console.log(`SIMPLE: Updated Resume URL to ${finalResumeUrl}`);
          }
        }
        
        // Update Job Count
        if (formData.jobCount) {
          const jobCountCol = headers.indexOf('How much Job Send');
          if (jobCountCol >= 0) {
            userSheet.getRange(i + 1, jobCountCol + 1).setValue(formData.jobCount);
            console.log(`SIMPLE: Updated Job Count to ${formData.jobCount}`);
          }
        }
        
        console.log(`SIMPLE: Successfully updated user data for ${formData.email}`);
        return true;
      }
    }
    
    return false;
  } catch (error) {
    console.error('Error updating user data:', error);
    return false;
  }
}

// Upload resume to Google Drive (if needed)
function uploadResumeToDrive(formData) {
  try {
    const folderId = '1YzPQqGd-CeYapkCSz0poYwp90m-oXG1F';
    const folder = DriveApp.getFolderById(folderId);
    
    const fileName = `${formData.firstName}_${formData.lastName}_resume_${new Date().getTime()}.${formData.resumeFileName ? formData.resumeFileName.split('.').pop() : 'pdf'}`;
    
    // Handle base64 data
    let fileData;
    if (formData.resumeFile && formData.resumeFile.includes(',')) {
      // Base64 data with prefix (data:type;base64,data)
      fileData = Utilities.base64Decode(formData.resumeFile.split(',')[1]);
    } else if (formData.resumeFile) {
      // Plain base64 data
      fileData = Utilities.base64Decode(formData.resumeFile);
    } else {
      throw new Error('No resume file data provided');
    }
    
    const mimeType = formData.resumeFileName && formData.resumeFileName.toLowerCase().includes('.pdf') ? 'application/pdf' : 'application/octet-stream';
    const blob = Utilities.newBlob(fileData, mimeType, fileName);
    
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    console.log(`Resume uploaded successfully: ${file.getUrl()}`);
    return file.getUrl();
  } catch (error) {
    console.error('Error uploading resume:', error);
    return '';
  }
}