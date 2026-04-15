import { MESSAGES, UPLOAD_CONFIG } from './constants';

/**
 * Validate question form data
 * @param {object} values - Form values
 * @returns {object} Validation result { isValid, errors }
 */
export const validateQuestionForm = (values) => {
  const errors = {};
  
  if (!values.questionText || values.questionText.trim() === '') {
    errors.questionText = MESSAGES.VALIDATION_QUESTION_REQUIRED;
  }
  
  if (!values.options || values.options.length < 2) {
    errors.options = MESSAGES.VALIDATION_OPTIONS_REQUIRED;
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

/**
 * Validate image file before upload
 * @param {File} file - File to validate
 * @returns {object} Validation result { isValid, error }
 */
export const validateImageFile = (file) => {
  if (!file) {
    return { isValid: false, error: 'No file provided' };
  }
  
  // Check file type
  if (!UPLOAD_CONFIG.ALLOWED_TYPES.includes(file.type)) {
    return { isValid: false, error: MESSAGES.ERROR_INVALID_IMAGE_TYPE };
  }
  
  // Check file size
  if (file.size > UPLOAD_CONFIG.MAX_SIZE) {
    return { isValid: false, error: MESSAGES.ERROR_IMAGE_TOO_LARGE };
  }
  
  return { isValid: true };
};

/**
 * Validate meeting number format
 * @param {string} meetingNumber - Meeting number to validate
 * @returns {boolean} Is valid
 */
export const validateMeetingNumber = (meetingNumber) => {
  if (!meetingNumber) return false;
  // Zoom meeting numbers are typically 9-11 digits
  return /^\d{9,11}$/.test(meetingNumber.replace(/\s/g, ''));
};
