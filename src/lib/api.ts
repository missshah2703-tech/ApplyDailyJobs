// Google Apps Script API Configuration - Version 38
const BASE_URL = 'https://script.google.com/macros/s/AKfycbz-Ki9mD-7eZbFXCAnn6CZnUR_qHdk0cKcpwcBHKEg-fK-MW2SST2q6sdd63vUSiuWj/exec';

export interface User {
  email: string;
  firstName: string;
  lastName: string;
  googleId?: string;
  package: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  user?: User;
}

export interface FormSubmitResponse {
  success: boolean;
  message: string;
}

export interface UserProfile {
  email: string;
  firstName: string;
  lastName: string;
  package: string;
  whatsappNo: string;
  currentLocation: string;
  preferredLocation: string;
  designation: string;
  expectedSalary: string;
  jobType: string;
  resumeUrl: string;
  jobCount: string;
}

export interface DashboardApplication {
  mode: string;
  'Time For Send'?: string;
  'Email Id'?: string;
  'Designation'?: string;
  'Company_Name'?: string;
  'Company_Location'?: string;
  'Apply_Link'?: string;
  'Company_Mail'?: string;
  'Status'?: string;
}

export interface DashboardStats {
  totalApplications: number;
  freeApplications: number;
  paidApplications: number;
  currentMode: string;
  hasUsedBothModes: boolean;
}

export interface DashboardData {
  success: boolean;
  applications: DashboardApplication[];
  profile: UserProfile;
  stats: DashboardStats;
  mode: string;
  count: number;
  message: string;
}

// API Functions
export async function login(email: string, password: string): Promise<LoginResponse> {
  try {
    const url = `${BASE_URL}?action=login&email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`;
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    return { success: false, message: 'Network error occurred' };
  }
}

export async function checkEmailExists(email: string): Promise<{exists: boolean, error?: string}> {
  try {
    const url = `${BASE_URL}?action=checkEmail&email=${encodeURIComponent(email)}`;
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    return { exists: false, error: 'Network error occurred' };
  }
}

export async function submitForm(formData: Record<string, unknown>): Promise<FormSubmitResponse> {
  try {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData)
    });
    return await response.json();
  } catch (error) {
    return { success: false, message: 'Network error occurred' };
  }
}

export async function getUserProfile(email: string): Promise<{success: boolean, profile?: UserProfile, message?: string}> {
  try {
    const url = `${BASE_URL}?action=getUserProfile&email=${encodeURIComponent(email)}`;
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    return { success: false, message: 'Network error occurred' };
  }
}

export async function getDashboardData(email: string): Promise<DashboardData> {
  try {
    const url = `${BASE_URL}?action=getDashboardData&email=${encodeURIComponent(email)}`;
    const response = await fetch(url);
    const data = await response.json();
    
    // Handle both old and new API response formats for backward compatibility
    if (data.success && data.applications) {
      return data; // New comprehensive format
    } else if (data.success && data.jobs) {
      // Old format - convert to new format
      return {
        success: true,
        applications: data.jobs || [],
        profile: data.profile || {},
        stats: {
          totalApplications: (data.jobs || []).length,
          freeApplications: data.mode === 'Free' ? (data.jobs || []).length : 0,
          paidApplications: data.mode === 'Paid' ? (data.jobs || []).length : 0,
          currentMode: data.mode || 'not selected',
          hasUsedBothModes: false
        },
        mode: data.mode || 'not selected',
        count: (data.jobs || []).length,
        message: data.message || 'Data loaded'
      };
    } else {
      return {
        success: false,
        applications: [],
        profile: {} as UserProfile,
        stats: {
          totalApplications: 0,
          freeApplications: 0,
          paidApplications: 0,
          currentMode: 'not selected',
          hasUsedBothModes: false
        },
        mode: 'not selected',
        count: 0,
        message: data.message || 'No data found'
      };
    }
  } catch (error) {
    return {
      success: false,
      applications: [],
      profile: {} as UserProfile,
      stats: {
        totalApplications: 0,
        freeApplications: 0,
        paidApplications: 0,
        currentMode: 'not selected',
        hasUsedBothModes: false
      },
      mode: 'not selected',
      count: 0,
      message: 'Network error occurred'
    };
  }
}
