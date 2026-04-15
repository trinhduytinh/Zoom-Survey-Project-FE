// API Configuration
export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  SOCKET_URL: import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000',
  TIMEOUT: 30000, // 30 seconds
};

// API Endpoints
export const API_ENDPOINTS = {
  // Meetings
  MEETINGS: '/api/meetings',
  MEETING_DETAILS: (id) => `/api/meetings/${id}`,
  MEETING_SIGNATURE: '/api/meetings/signature',

  // Survey/Questions
  QUESTIONS: '/api/survey/questions',
  CREATE_QUESTION: '/api/survey/questions',
  DELETE_QUESTION: (id) => `/api/survey/questions/${id}`,

  // Upload
  UPLOAD: '/api/upload',
  PROXY_IMAGE: '/api/proxy/image',

  // User role check
  CHECK_ROLE: '/api/meetings/check-role',
};

// Zoom SDK Configuration
export const ZOOM_CONFIG = {
  SDK_KEY: import.meta.env.VITE_ZOOM_SDK_KEY,
  LANGUAGE: 'en-US',
  CHINA: false,
  HOST_CLAIM_DELAY: 2000, // 2 seconds
  REDIRECT_DELAY: 1000, // 1 second
  RELOAD_DELAY: 1500, // 1.5 seconds
};

// Question Types
export const QUESTION_TYPES = {
  SINGLE_CHOICE: 'single_choice',
  MULTIPLE_CHOICE: 'multiple_choice',
  IMAGE_CHOICE: 'image_choice',
};

export const QUESTION_TYPE_LABELS = {
  [QUESTION_TYPES.SINGLE_CHOICE]: 'Single Choice',
  [QUESTION_TYPES.MULTIPLE_CHOICE]: 'Multiple Choice',
  [QUESTION_TYPES.IMAGE_CHOICE]: 'Image Choice',
};

// User Roles
export const USER_ROLES = {
  PARTICIPANT: 0,
  HOST: 1,
};

// Socket Events
export const SOCKET_EVENTS = {
  // Client -> Server
  JOIN_MEETING: 'join_meeting',
  HOST_START_SURVEY: 'host_start_survey',
  SUBMIT_VOTE: 'submit_vote',
  REQUEST_PARTICIPANTS: 'request_participants',

  // Server -> Client
  JOINED_MEETING: 'joined_meeting',
  RECEIVE_SURVEY: 'receive_survey',
  UPDATE_STATS: 'update_stats',
  PARTICIPANTS_UPDATE: 'participants_update',
  ERROR: 'error',
};

// Messages
export const MESSAGES = {
  // Success
  SUCCESS_QUESTION_CREATED: 'Question created successfully',
  SUCCESS_QUESTION_DELETED: 'Question deleted successfully',
  SUCCESS_IMAGE_UPLOADED: 'Image uploaded successfully',
  SUCCESS_VOTE_SUBMITTED: 'Vote submitted successfully',
  SUCCESS_SURVEY_STARTED: 'Survey started successfully',

  // Errors
  ERROR_LOADING_QUESTIONS: 'Failed to load questions',
  ERROR_CREATING_QUESTION: 'Failed to create question',
  ERROR_DELETING_QUESTION: 'Failed to delete question',
  ERROR_UPLOADING_IMAGE: 'Failed to upload image',
  ERROR_SUBMITTING_VOTE: 'Failed to submit vote',
  ERROR_MISSING_MEETING_ID: 'Meeting ID is required',
  ERROR_MISSING_CALLBACK: 'Callback function is not provided',
  ERROR_INVALID_IMAGE_TYPE: 'Only image files are allowed',
  ERROR_IMAGE_TOO_LARGE: 'Image size must be less than 5MB',
  ERROR_MISSING_DATA: 'Missing meeting or survey data',
  ERROR_MISSING_MEETING_NUMBER: 'Missing meeting number',
  ERROR_STARTING_SURVEY: 'Failed to start survey: ',
  ERROR_NO_MEETING_INFO: 'Meeting information not found',
  ERROR_MEETING_NOT_FOUND: 'Meeting not found or an error occurred',
  ERROR_CREATING_MEETING: 'Failed to create meeting',
  ERROR_ZOOM: 'Zoom Error',
  ERROR_ZOOM_JOIN_FAILED: 'Zoom Join Failed',
  ERROR_SOCKET_CONNECTION: 'Socket connection error',

  // Success
  SUCCESS_MEETING_CREATED: 'Meeting created successfully!',

  // Validation
  VALIDATION_QUESTION_REQUIRED: 'Please enter question content',
  VALIDATION_OPTIONS_REQUIRED: 'Please add at least 2 options',
  VALIDATION_OPTION_IMAGE_REQUIRED: 'Please upload image for this option',
  VALIDATION_MEETING_ID_REQUIRED: 'Please enter Meeting ID',
  VALIDATION_MEETING_ID_NUMBER: 'Meeting ID must be a number',
  VALIDATION_NAME_REQUIRED: 'Please enter your name',
  VALIDATION_NAME_MIN_LENGTH: 'Name must be at least 2 characters',
  VALIDATION_INVALID_EMAIL: 'Invalid email address',
  VALIDATION_TOPIC_REQUIRED: 'Please enter meeting topic',
  VALIDATION_ZOOM_MEETING_ID_REQUIRED: 'Please enter Zoom Meeting ID',
  VALIDATION_QUESTION_TYPE_REQUIRED: 'Please select a question type',

  // Info
  INFO_PLEASE_RETURN_DASHBOARD: 'Please return to Dashboard and join from there.',
  INFO_JOINING_MEETING: 'Joining meeting...',
  INFO_PLEASE_WAIT: 'Please wait a moment',
  INFO_NO_UNANSWERED_QUESTIONS: 'No unanswered questions',
  INFO_NO_RESULTS: 'No results yet',
  INFO_RESULTS_AFTER_VOTES: 'Results will appear after votes are submitted',
  INFO_WAIT_UPLOAD: 'Please wait for image upload to complete before saving',
  INFO_MEETING_RELOADING: 'Meeting is reloading, please wait...',
  INFO_JOINING_MEETING_ZOOM: 'Joining meeting...',
  INFO_JOINING_MEETING_ZOOM: 'Joining meeting...',

  // Actions
  ACTION_BACK_TO_DASHBOARD: 'Back to Dashboard',
  ACTION_ANSWER: 'Answer',
  ACTION_JOIN_NOW: 'JOIN NOW',
  ACTION_CREATE_MEETING: 'Create New Meeting (For Host)',
  ACTION_START_MEETING: 'Start Meeting',

  // Labels
  LABEL_UNANSWERED_QUESTIONS: 'Unanswered Questions',
  LABEL_SURVEY_RESULTS: 'Survey Results',
  LABEL_QUESTION: 'Question',
  LABEL_TOTAL_VOTES: 'Total votes',
  LABEL_ANSWERS: 'answers',
  LABEL_JOIN_MEETING: 'JOIN MEETING',
  LABEL_YOUR_NAME: 'Your Name',
  LABEL_USERS_VOTED: 'users voted',
  LABEL_EMAIL_OPTIONAL: 'Email (Optional)',
  LABEL_PASSWORD: 'Password',
  LABEL_MEETING_TOPIC: 'Meeting Topic',
  LABEL_ZOOM_MEETING_ID: 'Zoom Meeting ID',
  LABEL_HOST_EMAIL: 'Host Email',
  LABEL_CREATE_NEW_MEETING: 'Create New Meeting',
  LABEL_QUESTION_TYPE: 'Question Type',

  // Placeholders
  PLACEHOLDER_MEETING_ID: 'Enter Meeting ID',
  PLACEHOLDER_YOUR_NAME: 'Enter your name',
  PLACEHOLDER_EMAIL: 'Enter your email',
  PLACEHOLDER_PASSWORD: 'Enter password (if any)',
  PLACEHOLDER_TOPIC: 'Enter meeting topic (e.g., Weekly Team Meeting)',
  PLACEHOLDER_ZOOM_ID: 'Enter Zoom Meeting ID',
  PLACEHOLDER_HOST_EMAIL: 'Enter host email address',

  // Info Messages
  INFO_EMAIL_FOR_HOST: '💡 Only hosts need to enter email to regain control',
};

// Upload Configuration
export const UPLOAD_CONFIG = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
};

// Tabs Configuration
export const TAB_KEYS = {
  QUESTIONS: '1',
  RESULTS: '2',
  CREATE: '3',
  POLL_RESULTS: '4',
  PARTICIPANTS: '5',
  UNANSWERED: 'unanswered',
};

// Local Storage Keys
export const STORAGE_KEYS = {
  USER_NAME: 'zoom_survey_user_name',
  MEETING_HISTORY: 'zoom_survey_meeting_history',
};
