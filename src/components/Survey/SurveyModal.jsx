import { useState, useEffect } from 'react';
import { Modal, Radio, Checkbox, Button, Image, message, Typography, Space } from 'antd';
import { ZoomInOutlined } from '@ant-design/icons';
import { QUESTION_TYPES, MESSAGES, API_CONFIG } from '../../utils';
import { getProxyImageUrl } from '../../utils/helpers';
import './SurveyModal.scss';

const { Text } = Typography;

/**
 * SurveyModal Component
 * Component hiển thị modal khảo sát với câu hỏi và các lựa chọn
 * Hỗ trợ 3 loại câu hỏi:
 * - single_choice: Chọn 1 đáp án (Radio)
 * - multiple_choice: Chọn nhiều đáp án (Checkbox)
 * - image_choice: Chọn đáp án với hình ảnh (Radio với image)
 * 
 * @param {boolean} visible - Hiển thị/ẩn modal
 * @param {object} surveyData - Dữ liệu survey: { question_id, text, type, options, image_url? }
 * @param {function} onSubmit - Hàm callback khi submit: (optionIds) => void
 * @param {function} onCancel - Hàm callback khi đóng modal (optional)
 */
const SurveyModal = ({ visible, surveyData, onSubmit, onCancel }) => {
  const [selectedOption, setSelectedOption] = useState(null); // For single choice
  const [selectedOptions, setSelectedOptions] = useState([]); // For multiple choice
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  // Reset state khi modal mở/đóng hoặc surveyData thay đổi
  useEffect(() => {
    if (visible && surveyData) {
      setSelectedOption(null);
      setSelectedOptions([]);
      setIsSubmitted(false);
      setLoading(false);
    }
  }, [visible, surveyData?.question_id]);

  const questionType = surveyData?.type || QUESTION_TYPES.SINGLE_CHOICE;

  /**
   * Xử lý khi user chọn đáp án (single choice)
   */
  const handleOptionChange = (e) => {
    if (!isSubmitted) {
      setSelectedOption(e.target.value);
    }
  };

  /**
   * Xử lý khi user chọn đáp án (multiple choice)
   */
  const handleMultipleChange = (checkedValues) => {
    if (!isSubmitted) {
      setSelectedOptions(checkedValues);
    }
  };

  /**
   * Xử lý khi user submit câu trả lời
   */
  const handleSubmit = async () => {
    // Validation based on question type
    if (questionType === QUESTION_TYPES.MULTIPLE_CHOICE) {
      if (!selectedOptions || selectedOptions.length === 0) {
        message.warning('Please select at least one answer!');
        return;
      }
    } else {
      if (!selectedOption) {
        message.warning('Please select an answer before submitting!');
        return;
      }
    }

    if (isSubmitted) {
      return;
    }

    try {
      setLoading(true);
      
      // Call onSubmit with selected option ID(s)
      const optionsToSubmit = questionType === QUESTION_TYPES.MULTIPLE_CHOICE 
        ? selectedOptions 
        : [selectedOption];
      
      await onSubmit(optionsToSubmit);
      
      // Mark as submitted
      setIsSubmitted(true);
      message.success(MESSAGES.SUCCESS_VOTE_SUBMITTED);
      
      // Auto close modal after 2 seconds
      setTimeout(() => {
        if (onCancel) {
          onCancel();
        }
      }, 2000);
    } catch (error) {
      message.error(MESSAGES.ERROR_SUBMITTING_VOTE);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Xử lý khi đóng modal (chỉ cho phép đóng nếu chưa submit)
   */
  const handleCancel = () => {
    if (!isSubmitted && onCancel) {
      onCancel();
    }
  };

  // Kiểm tra surveyData có hợp lệ không
  if (!surveyData) {
    return null;
  }

  const { text, options, image_url } = surveyData;

  const proxiedImageUrl = getProxyImageUrl(image_url);

  // Format options với prefix A, B, C...
  const formattedOptions = options && options.length > 0
    ? options.map((option, index) => ({
        ...option,
        prefix: String.fromCharCode(65 + index), // A, B, C, D...
        displayLabel: `${String.fromCharCode(65 + index)}. ${option.label || option.text || option.name || `Option ${index + 1}`}`,
      }))
    : [];

  // Determine instruction text based on question type
  const getInstructionText = () => {
    switch (questionType) {
      case QUESTION_TYPES.MULTIPLE_CHOICE:
        return '(Select multiple answers)';
      case QUESTION_TYPES.IMAGE_CHOICE:
        return '(Select answer based on image)';
      default:
        return '(Select one answer)';
    }
  };

  return (
    <Modal
      title={
        <div className="survey-modal-title">
          <Text strong style={{ fontSize: '20px', letterSpacing: '1px' }}>
            SURVEY
          </Text>
        </div>
      }
      open={visible}
      onCancel={handleCancel}
      footer={null}
      width={600}
      closable={!isSubmitted}
      maskClosable={false} // Bắt buộc user phải trả lời, không cho đóng bằng cách click ra ngoài
      className="survey-modal"
      centered
      styles={{ mask: { backgroundColor: 'rgba(0, 0, 0, 0.6)' } }} // Màn hình mờ đi (Ant Design 5.x syntax)
    >
      <div className="survey-modal-content">
        {/* Hiển thị câu hỏi */}
        <div className="survey-question">
          <Text strong style={{ fontSize: '16px', color: '#262626' }}>
            Q: {text || 'Survey Question'}
          </Text>
          <div style={{ marginTop: '4px' }}>
            <Text type="secondary" style={{ fontSize: '13px' }}>
              {getInstructionText()}
            </Text>
          </div>
        </div>

        {/* Hiển thị ảnh nếu có */}
        {image_url ? (
          <div className="survey-image-container">
            <div className="survey-image-wrapper">
              <Image
                src={proxiedImageUrl}
                crossOrigin="anonymous"
                alt="Illustration"
                preview={{
                  mask: (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <ZoomInOutlined /> Zoom
                    </div>
                  ),
                }}
                style={{
                  width: '100%',
                  maxWidth: '300px',
                  height: 'auto',
                  maxHeight: '200px',
                  objectFit: 'contain',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            </div>
          </div>
        ) : null}

        {/* Display options list */}
        <div className="survey-options">
          {questionType === QUESTION_TYPES.MULTIPLE_CHOICE ? (
            // Multiple Choice - Checkbox
            <Checkbox.Group
              onChange={handleMultipleChange}
              value={selectedOptions}
              disabled={isSubmitted || loading}
              className="survey-checkbox-group"
              style={{ width: '100%' }}
            >
              <Space direction="vertical" style={{ width: '100%' }} size="middle">
                {formattedOptions.length > 0 ? (
                  formattedOptions.map((option) => (
                    <Checkbox
                      key={option.id || option.option_id}
                      value={option.id || option.option_id}
                      className="survey-checkbox-item"
                    >
                      {option.displayLabel}
                    </Checkbox>
                  ))
                ) : (
                  <div className="survey-no-options">
                    <Text type="secondary">No answers available</Text>
                  </div>
                )}
              </Space>
            </Checkbox.Group>
          ) : questionType === QUESTION_TYPES.IMAGE_CHOICE ? (
            // Image Choice - Radio with Images in Grid Layout (2 columns)
            <Radio.Group
              onChange={handleOptionChange}
              value={selectedOption}
              disabled={isSubmitted || loading}
              className="survey-radio-group survey-image-choice-group"
              style={{ width: '100%' }}
            >
              <Image.PreviewGroup>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(2, 1fr)', 
                  gap: '16px',
                  width: '100%'
                }}>
                  {formattedOptions.length > 0 ? (
                    formattedOptions.map((option) => {
                      const optionImageUrl = getProxyImageUrl(option.image_url);
                      console.log('Option:', option.id, 'Image URL:', option.image_url, 'Proxied:', optionImageUrl);
                      
                      return (
                        <div
                          key={option.id || option.option_id}
                          style={{
                            border: selectedOption === (option.id || option.option_id) 
                              ? '3px solid #1890ff' 
                              : '2px solid #f0f0f0',
                            borderRadius: '12px',
                            padding: '12px',
                            cursor: isSubmitted || loading ? 'not-allowed' : 'pointer',
                            transition: 'all 0.3s',
                            backgroundColor: selectedOption === (option.id || option.option_id) 
                              ? '#e6f7ff' 
                              : '#fff',
                            opacity: isSubmitted || loading ? 0.6 : 1,
                            position: 'relative',
                          }}
                          onClick={() => {
                            if (!isSubmitted && !loading) {
                              handleOptionChange({ target: { value: option.id || option.option_id } });
                            }
                          }}
                        >
                          <Radio
                            value={option.id || option.option_id}
                            className="survey-radio-item survey-image-choice-item"
                            style={{ marginBottom: '8px' }}
                          >
                            <Text strong>{option.prefix}</Text>
                          </Radio>
                          {optionImageUrl && (
                            <div style={{ textAlign: 'center', marginTop: '8px', position: 'relative' }}>
                              <Image
                                src={optionImageUrl}
                                crossOrigin="anonymous"
                                alt={option.prefix}
                                preview={{
                                  mask: (
                                    <div style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                      <ZoomInOutlined /> View
                                    </div>
                                  ),
                                }}
                                style={{
                                  width: '100%',
                                  height: '150px',
                                  objectFit: 'cover',
                                  borderRadius: '8px',
                                  border: '1px solid #e8e8e8',
                                  cursor: 'zoom-in',
                                }}
                                onError={(e) => {
                                  console.error('Option image load error:', e);
                                  e.target.style.display = 'none';
                                }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                  <div className="survey-no-options">
                    <Text type="secondary">No answers available</Text>
                  </div>
                )}
              </div>
              </Image.PreviewGroup>
            </Radio.Group>
          ) : (
            // Single Choice - Radio
            <Radio.Group
              onChange={handleOptionChange}
              value={selectedOption}
              disabled={isSubmitted || loading}
              className="survey-radio-group"
            >
              <Space direction="vertical" style={{ width: '100%' }} size="middle">
                {formattedOptions.length > 0 ? (
                  formattedOptions.map((option) => (
                    <Radio
                      key={option.id || option.option_id}
                      value={option.id || option.option_id}
                      className="survey-radio-item"
                    >
                      {option.displayLabel}
                    </Radio>
                  ))
                ) : (
                  <div className="survey-no-options">
                    <Text type="secondary">No answers available</Text>
                  </div>
                )}
              </Space>
            </Radio.Group>
          )}
        </div>

        {/* Thông báo sau khi submit */}
        {isSubmitted && (
          <div className="survey-submitted-message">
            <Text type="success" strong>
              ✓ Submitted, please wait for results...
            </Text>
          </div>
        )}

        {/* Nút submit */}
        <div className="survey-actions">
          <Button
            type="primary"
            size="large"
            onClick={handleSubmit}
            disabled={
              questionType === 'multiple_choice'
                ? (!selectedOptions || selectedOptions.length === 0 || isSubmitted)
                : (!selectedOption || isSubmitted)
            }
            loading={loading}
            block
            className="survey-submit-button"
          >
            {isSubmitted ? 'Submitted' : 'SUBMIT ANSWER'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default SurveyModal;
