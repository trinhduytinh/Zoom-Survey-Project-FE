import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import { getQuestions, createQuestion as createQuestionApi, deleteQuestion as deleteQuestionApi } from '../services/api';
import { MESSAGES } from '../utils/constants';

/**
 * Custom hook for managing survey questions
 * @param {number} meetingId - Meeting ID
 * @returns {object} Survey state and functions
 */
const useSurvey = (meetingId) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  /**
   * Load questions from API
   */
  const loadQuestions = useCallback(async () => {
    if (!meetingId) return;

    try {
      setLoading(true);
      const response = await getQuestions(meetingId);
      
      if (response.success && response.data) {
        const formattedQuestions = response.data.map(q => ({
          id: q.id,
          content: q.content,
          text: q.content,
          type: q.type || 'single_choice',
          image_url: q.image_url,
          hasImage: !!q.image_url,
          options: q.options || [],
        }));
        setQuestions(formattedQuestions);
      }
    } catch (error) {
      console.error('Error loading questions:', error);
      message.error(MESSAGES.ERROR_LOADING_QUESTIONS);
    } finally {
      setLoading(false);
    }
  }, [meetingId]);

  /**
   * Create a new question
   * @param {object} questionData - Question data
   * @returns {Promise<boolean>} Success status
   */
  const createQuestion = useCallback(async (questionData) => {
    try {
      setSaving(true);
      const response = await createQuestionApi(questionData);
      
      if (response.success) {
        message.success(MESSAGES.SUCCESS_QUESTION_CREATED);
        await loadQuestions(); // Reload questions
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error creating question:', error);
      message.error(MESSAGES.ERROR_CREATING_QUESTION);
      return false;
    } finally {
      setSaving(false);
    }
  }, [loadQuestions]);

  /**
   * Delete a question
   * @param {number} questionId - Question ID to delete
   * @returns {Promise<boolean>} Success status
   */
  const deleteQuestion = useCallback(async (questionId) => {
    try {
      const response = await deleteQuestionApi(questionId);
      
      if (response.success) {
        message.success(MESSAGES.SUCCESS_QUESTION_DELETED);
        await loadQuestions(); // Reload questions
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error deleting question:', error);
      message.error(MESSAGES.ERROR_DELETING_QUESTION);
      return false;
    }
  }, [loadQuestions]);

  /**
   * Load questions on mount or when meetingId changes
   */
  useEffect(() => {
    if (meetingId) {
      loadQuestions();
    }
  }, [meetingId, loadQuestions]);

  return {
    questions,
    loading,
    saving,
    loadQuestions,
    createQuestion,
    deleteQuestion,
  };
};

export default useSurvey;
