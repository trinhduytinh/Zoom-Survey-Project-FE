import { useState, useCallback } from 'react';
import { message } from 'antd';
import { uploadImage as uploadImageApi } from '../services/api';
import { validateImageFile } from '../utils/validators';
import { MESSAGES } from '../utils/constants';

/**
 * Custom hook for handling image uploads
 * @returns {object} Upload state and functions
 */
const useImageUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState(null);

  /**
   * Upload image file
   * @param {File} file - Image file to upload
   * @returns {Promise<string|null>} Uploaded image URL or null if failed
   */
  const uploadImage = useCallback(async (file) => {
    // Validate file
    const validation = validateImageFile(file);
    if (!validation.isValid) {
      message.error(validation.error);
      return null;
    }

    try {
      setUploading(true);
      const url = await uploadImageApi(file);
      setImageUrl(url);
      message.success(MESSAGES.SUCCESS_IMAGE_UPLOADED);
      return url;
    } catch (error) {
      console.error('Error uploading image:', error);
      message.error(MESSAGES.ERROR_UPLOADING_IMAGE);
      return null;
    } finally {
      setUploading(false);
    }
  }, []);

  /**
   * Reset upload state
   */
  const resetUpload = useCallback(() => {
    setImageUrl(null);
  }, []);

  return {
    uploading,
    imageUrl,
    uploadImage,
    resetUpload,
    setImageUrl,
  };
};

export default useImageUpload;
