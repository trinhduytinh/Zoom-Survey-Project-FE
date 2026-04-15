import { useState, useEffect } from 'react';
import { Card, Form, Input, Button, TimePicker, message, Space, Upload, List, Divider, Select } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { createMeeting, uploadImage, createQuestion, getQuestions, deleteQuestion } from '../services/api';
import { MESSAGES, QUESTION_TYPES, QUESTION_TYPE_LABELS, getProxyImageUrl } from '../utils';
import './AdminPage.scss';

const { TextArea } = Input;
const { Option } = Select;

const AdminPage = () => {
  const navigate = useNavigate();
  const [meetingForm] = Form.useForm();
  const [questionForm] = Form.useForm();

  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [meetingResult, setMeetingResult] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [imageFileList, setImageFileList] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [selectedQuestionType, setSelectedQuestionType] = useState(QUESTION_TYPES.SINGLE_CHOICE);
  const [optionImages, setOptionImages] = useState({}); // {optionIndex: imageUrl}

  // Debug log
  console.log('[AdminPage] Render - selectedQuestionType:', selectedQuestionType, 'imageUrl:', imageUrl);

  /**
   * Handle question type change
   */
  const handleQuestionTypeChange = (value) => {
    console.log('[AdminPage] Question type changed to:', value);
    setSelectedQuestionType(value);
    // Reset option images when switching away from image_choice
    if (value !== QUESTION_TYPES.IMAGE_CHOICE) {
      setOptionImages({});
    } else {
      // Reset question image when switching to IMAGE_CHOICE
      console.log('[AdminPage] Resetting question image for IMAGE_CHOICE');
      setImageUrl(null);
      setImageFileList([]);
    }
  };

  /**
   * Handle option image upload
   * Note: Call API directly instead of using hook to avoid setting question imageUrl
   */
  const handleOptionImageUpload = async (file, optionIndex) => {
    console.log('[AdminPage] handleOptionImageUpload called for option', optionIndex);
    try {
      // Call uploadImage API directly (not through hook) to avoid setting imageUrl state
      const url = await uploadImage(file);
      console.log('[AdminPage] Option image uploaded:', optionIndex, url);
      setOptionImages(prev => ({
        ...prev,
        [optionIndex]: url,
      }));
      message.success(MESSAGES.SUCCESS_IMAGE_UPLOADED);
      return false;
    } catch (error) {
      console.error('[AdminPage] Error uploading option image:', error);
      message.error(MESSAGES.ERROR_UPLOADING_IMAGE);
      return false;
    }
  };

  /**
   * Handle remove option image
   */
  const handleRemoveOptionImage = (optionIndex) => {
    setOptionImages(prev => {
      const newImages = { ...prev };
      delete newImages[optionIndex];
      return newImages;
    });
  };

  /**
   * Xử lý quay lại Dashboard
   */
  const handleBack = () => {
    navigate('/');
  };

  /**
   * Xử lý tạo meeting
   */
  const handleCreateMeeting = async (values) => {
    const { topic, time, hostName, hostEmail } = values;

    try {
      setCreatingMeeting(true);

      // Validation
      if (!hostName || !hostName.trim()) {
        message.error(MESSAGES.VALIDATION_NAME_REQUIRED);
        return;
      }

      if (!hostEmail || !hostEmail.trim()) {
        message.error(MESSAGES.VALIDATION_INVALID_EMAIL);
        return;
      }

      // Format time nếu có
      let startTime = null;
      if (time) {
        startTime = time.format('YYYY-MM-DDTHH:mm:ss');
      }

      // Call API to create meeting
      const response = await createMeeting(topic, startTime, hostName.trim(), hostEmail.trim());

      // Save result - use DATABASE ID (not Zoom Meeting Number) for navigation
      const databaseMeetingId = response.meeting?.id;  // Database ID (44)
      const zoomMeetingNumber = response.meeting?.zoom_meeting_id;  // Zoom Meeting Number (81768727673)

      setMeetingResult({
        meetingId: databaseMeetingId?.toString() || '',  // DB ID for API calls
        zoomMeetingId: zoomMeetingNumber?.toString() || '',  // Zoom number for display
        password: response.zoom_password || '',
        topic: response.meeting?.topic || topic,
        host: response.host,
      });

      message.success(MESSAGES.SUCCESS_MEETING_CREATED);
    } catch (error) {
      message.error(
        error.response?.data?.error ||
        MESSAGES.ERROR_CREATING_MEETING
      );
    } finally {
      setCreatingMeeting(false);
    }
  };

  /**
   * Xử lý upload ảnh
   */
  const handleImageUpload = async (file) => {
    console.log('[AdminPage] handleImageUpload called for QUESTION image');

    // Prevent upload if in IMAGE_CHOICE mode (shouldn't happen, but safety check)
    if (selectedQuestionType === QUESTION_TYPES.IMAGE_CHOICE) {
      console.log('[AdminPage] Blocked question image upload in IMAGE_CHOICE mode');
      return false;
    }

    try {
      setUploading(true);

      const url = await uploadImage(file);
      console.log('[AdminPage] Question image uploaded:', url);

      setImageUrl(url);
      message.success(MESSAGES.SUCCESS_IMAGE_UPLOADED);
      return false;
    } catch (error) {
      console.error('[AdminPage] Error uploading question image:', error);
      message.error(MESSAGES.ERROR_UPLOADING_IMAGE);
      return false;
    } finally {
      setUploading(false);
    }
  };

  /**
   * Xử lý change file list
   */
  const handleImageChange = ({ fileList: newFileList }) => {
    setImageFileList(newFileList);
  };

  /**
   * Xử lý xóa ảnh
   */
  const handleRemoveImage = () => {
    setImageUrl(null);
    setImageFileList([]);
    questionForm.setFieldsValue({ image: null });
    return true;
  };

  /**
   * Load danh sách câu hỏi từ API
   */
  const loadQuestions = async () => {
    if (!meetingResult?.meetingId) {
      setQuestions([]);
      return;
    }

    const meetingId = meetingResult.meetingId;

    try {
      setLoadingQuestions(true);
      const response = await getQuestions(meetingId);

      if (response.success) {
        // Format data để hiển thị
        const formattedQuestions = (response.data || []).map(q => ({
          id: q.id,
          text: q.content,
          content: q.content,
          hasImage: !!q.image_url,
          image_url: q.image_url,
          options: q.options || [],
        }));

        setQuestions(formattedQuestions);
      } else {
        setQuestions([]);
      }
    } catch (error) {
      setQuestions([]);
      if (error.response?.status !== 200) {
        message.error(MESSAGES.ERROR_LOADING_QUESTIONS);
      }
    } finally {
      setLoadingQuestions(false);
    }
  };

  /**
   * useEffect: Load questions khi có meetingResult
   */
  useEffect(() => {
    if (meetingResult?.meetingId) {
      loadQuestions();
    }
  }, [meetingResult?.meetingId]);

  /**
   * Xử lý lưu câu hỏi vào Database
   */
  const handleSaveQuestion = async (values) => {
    const { questionText, options } = values;

    if (!options || options.length < 2) {
      message.error(MESSAGES.VALIDATION_OPTIONS_REQUIRED);
      return;
    }

    if (values.image && !imageUrl) {
      message.warning(MESSAGES.INFO_WAIT_UPLOAD);
      return;
    }

    try {
      setSavingQuestion(true);

      // Format options
      const formattedOptions = options
        .filter(opt => opt !== undefined && opt !== null)
        .map((opt, index) => {
          // For image_choice, label is optional (use default if empty)
          const label = opt?.label?.trim() || `Option ${String.fromCharCode(65 + index)}`;
          return {
            label: label,
            image_url: optionImages[index] || null,
          };
        });

      if (formattedOptions.length < 2) {
        message.error(MESSAGES.VALIDATION_OPTIONS_REQUIRED);
        return;
      }

      // Validate image_choice type: all options must have images
      if (values.questionType === QUESTION_TYPES.IMAGE_CHOICE) {
        const missingImages = formattedOptions.some(opt => !opt.image_url);
        if (missingImages) {
          message.error(MESSAGES.VALIDATION_OPTION_IMAGE_REQUIRED);
          return;
        }
      }

      const questionData = {
        content: questionText.trim(),
        image_url: imageUrl || null,
        meeting_id: meetingResult?.meetingId ? parseInt(meetingResult.meetingId) : null,
        type: values.questionType || QUESTION_TYPES.SINGLE_CHOICE,
        options: formattedOptions,
      };

      const response = await createQuestion(questionData);

      if (response.success) {
        message.success(MESSAGES.SUCCESS_QUESTION_CREATED);

        questionForm.resetFields();
        setImageUrl(null);
        setImageFileList([]);
        setOptionImages({}); // Reset option images
        setSelectedQuestionType(QUESTION_TYPES.SINGLE_CHOICE);

        await loadQuestions();
      } else {
        message.error(response.error || MESSAGES.ERROR_CREATING_QUESTION);
      }
    } catch (error) {
      message.error(
        error.response?.data?.error ||
        MESSAGES.ERROR_CREATING_QUESTION
      );
    } finally {
      setSavingQuestion(false);
    }
  };

  /**
   * Xử lý xóa câu hỏi
   */
  const handleDeleteQuestion = async (questionId) => {
    try {
      const response = await deleteQuestion(questionId);
      if (response.success) {
        message.success(MESSAGES.SUCCESS_QUESTION_DELETED);
        await loadQuestions();
      } else {
        message.error(response.error || MESSAGES.ERROR_DELETING_QUESTION);
      }
    } catch (error) {
      message.error(
        error.response?.data?.error ||
        MESSAGES.ERROR_DELETING_QUESTION
      );
    }
  };

  /**
   * Xử lý bắt đầu vào họp
   */
  const handleStartMeeting = () => {
    if (!meetingResult || !meetingResult.meetingId) {
      message.warning('Please create a meeting first');
      return;
    }

    // Lấy hostName từ form
    const hostName = meetingForm.getFieldValue('hostName') || 'Host';

    navigate('/meeting', {
      state: {
        meetingId: meetingResult.meetingId,
        password: meetingResult.password,
        userName: hostName,
        role: 1, // Host
      },
    });
  };

  return (
    <div className="admin-page">
      {/* Header */}
      <div className="admin-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={handleBack}
          className="admin-back-button"
        >
          Back
        </Button>
        <h1 className="admin-title">Admin Panel</h1>
      </div>

      <div className="admin-content">
        {/* Section 1: Thông tin cuộc họp */}
        <Card title="1. MEETING INFORMATION" className="admin-section-card">
          <Form
            form={meetingForm}
            layout="vertical"
            onFinish={handleCreateMeeting}
            autoComplete="off"
          >
            <Form.Item
              label="Host Name"
              name="hostName"
              rules={[
                { required: true, message: 'Please enter host name' },
                { min: 2, message: 'Host name must be at least 2 characters' },
              ]}
            >
              <Input
                placeholder="John Doe"
                size="large"
                maxLength={255}
              />
            </Form.Item>

            <Form.Item
              label="Host Email"
              name="hostEmail"
              rules={[
                { required: true, message: 'Please enter host email' },
                { type: 'email', message: 'Invalid email' },
              ]}
            >
              <Input
                placeholder="host@example.com"
                size="large"
                type="email"
                maxLength={255}
              />
            </Form.Item>

            <Form.Item
              label={MESSAGES.LABEL_MEETING_TOPIC}
              name="topic"
              rules={[
                { required: true, message: MESSAGES.VALIDATION_TOPIC_REQUIRED },
                { min: 3, message: 'Topic must be at least 3 characters' },
              ]}
            >
              <Input
                placeholder={MESSAGES.PLACEHOLDER_TOPIC}
                size="large"
                maxLength={500}
              />
            </Form.Item>

            <Form.Item
              label="Time"
              name="time"
              initialValue={dayjs()}
            >
              <TimePicker
                format="HH:mm A"
                size="large"
                style={{ width: '100%' }}
                showNow
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={creatingMeeting}
                className="admin-create-meeting-button"
              >
                CREATE MEETING
              </Button>
            </Form.Item>
          </Form>

          {/* Hiển thị kết quả sau khi tạo meeting */}
          {meetingResult && (
            <div className="admin-meeting-result">
              <Divider />
              <div className="result-info">
                <div className="result-item">
                  <span className="result-label">Meeting ID:</span>
                  <span className="result-value">{meetingResult.zoomMeetingId || meetingResult.meetingId}</span>
                </div>
                <div className="result-item">
                  <span className="result-label">Password:</span>
                  <span className="result-value">{meetingResult.password || 'None'}</span>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Section 2: Soạn câu hỏi khảo sát - Chỉ hiển thị sau khi tạo meeting */}
        {meetingResult && (
          <Card title="2. CREATE SURVEY QUESTIONS (Question Bank)" className="admin-section-card">
            <Form
              form={questionForm}
              layout="vertical"
              onFinish={handleSaveQuestion}
              autoComplete="off"
            >
              <Form.Item
                label="Question Content"
                name="questionText"
                rules={[
                  { required: true, message: 'Please enter question content' },
                ]}
              >
                <TextArea
                  rows={3}
                  placeholder="How do you like this feature?"
                  maxLength={500}
                  showCount
                />
              </Form.Item>

              <Form.Item
                label={MESSAGES.LABEL_QUESTION_TYPE}
                name="questionType"
                initialValue={QUESTION_TYPES.SINGLE_CHOICE}
                rules={[{ required: true, message: MESSAGES.VALIDATION_QUESTION_TYPE_REQUIRED }]}
              >
                <Select
                  size="large"
                  placeholder="Select question type"
                  onChange={handleQuestionTypeChange}
                >
                  <Option value={QUESTION_TYPES.SINGLE_CHOICE}>{QUESTION_TYPE_LABELS[QUESTION_TYPES.SINGLE_CHOICE]}</Option>
                  <Option value={QUESTION_TYPES.MULTIPLE_CHOICE}>{QUESTION_TYPE_LABELS[QUESTION_TYPES.MULTIPLE_CHOICE]}</Option>
                  <Option value={QUESTION_TYPES.IMAGE_CHOICE}>{QUESTION_TYPE_LABELS[QUESTION_TYPES.IMAGE_CHOICE]}</Option>
                </Select>
              </Form.Item>

              {/* Only show question image for non-IMAGE_CHOICE types */}
              {selectedQuestionType !== QUESTION_TYPES.IMAGE_CHOICE && (
                <Form.Item label="Illustration Image" name="image">
                  <div style={{ marginBottom: 16 }}>
                    {imageUrl && (
                      <div style={{ marginBottom: 16, textAlign: 'center' }}>
                        <img
                          src={getProxyImageUrl(imageUrl)}
                          crossOrigin="anonymous"
                          alt="Preview"
                          style={{
                            maxWidth: '200px',
                            maxHeight: '200px',
                            borderRadius: '8px',
                            border: '1px solid #d9d9d9'
                          }}
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                        <div style={{ marginTop: 8 }}>
                          <Button type="link" danger size="small" onClick={handleRemoveImage}>
                            <DeleteOutlined /> Remove image
                          </Button>
                        </div>
                      </div>
                    )}
                    {!imageUrl && (
                      <Upload
                        beforeUpload={handleImageUpload}
                        onRemove={handleRemoveImage}
                        maxCount={1}
                        accept="image/*"
                        listType="picture-card"
                        showUploadList={false}
                      >
                        <div>
                          <UploadOutlined style={{ fontSize: '32px', color: '#1890ff' }} />
                          <div style={{ marginTop: 8, color: '#1890ff' }}>Upload Image</div>
                        </div>
                      </Upload>
                    )}
                  </div>
                </Form.Item>
              )}

              <Form.Item label="Answers" required>
                <Form.List name="options">
                  {(fields, { add, remove }) => (
                    <div>
                      {fields.map(({ key, name, ...restField }) => (
                        <div key={key} style={{ marginBottom: 16, padding: 12, border: '1px solid #f0f0f0', borderRadius: 8 }}>
                          {/* For IMAGE_CHOICE: Only show image upload, hide text input */}
                          {selectedQuestionType === QUESTION_TYPES.IMAGE_CHOICE ? (
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <span style={{ fontWeight: 500, fontSize: 14 }}>Option {String.fromCharCode(65 + name)}</span>
                                {fields.length > 2 && (
                                  <Button
                                    type="text"
                                    danger
                                    icon={<DeleteOutlined />}
                                    onClick={() => {
                                      remove(name);
                                      handleRemoveOptionImage(name);
                                    }}
                                  />
                                )}
                              </div>
                              {optionImages[name] ? (
                                <div style={{ textAlign: 'center' }}>
                                  <img
                                    src={getProxyImageUrl(optionImages[name])}
                                    crossOrigin="anonymous"
                                    alt={`Option ${String.fromCharCode(65 + name)}`}
                                    style={{
                                      maxWidth: '200px',
                                      maxHeight: '200px',
                                      borderRadius: '4px',
                                      border: '1px solid #d9d9d9'
                                    }}
                                    onError={(e) => {
                                      e.target.style.display = 'none';
                                    }}
                                  />
                                  <div style={{ marginTop: 8 }}>
                                    <Button
                                      type="link"
                                      danger
                                      size="small"
                                      onClick={() => handleRemoveOptionImage(name)}
                                    >
                                      <DeleteOutlined /> Remove image
                                    </Button>
                                  </div>
                                </div>
                              ) : (
                                <Upload
                                  beforeUpload={(file) => handleOptionImageUpload(file, name)}
                                  maxCount={1}
                                  accept="image/*"
                                  listType="picture-card"
                                  showUploadList={false}
                                >
                                  <div>
                                    <UploadOutlined style={{ fontSize: '32px', color: '#1890ff' }} />
                                    <div style={{ marginTop: 8, fontSize: '14px', color: '#1890ff' }}>Upload image</div>
                                  </div>
                                </Upload>
                              )}
                              {/* Hidden field to maintain form structure */}
                              <Form.Item
                                {...restField}
                                name={[name, 'label']}
                                style={{ display: 'none' }}
                              >
                                <Input />
                              </Form.Item>
                            </div>
                          ) : (
                            // For SINGLE_CHOICE and MULTIPLE_CHOICE: Show text input only
                            <Space style={{ display: 'flex' }} align="baseline">
                              <Form.Item
                                {...restField}
                                name={[name, 'label']}
                                rules={[{ required: true, message: 'Please enter answer' }]}
                                style={{ flex: 1, marginBottom: 0 }}
                              >
                                <Input
                                  placeholder={`Answer ${String.fromCharCode(65 + name)}`}
                                  maxLength={200}
                                  prefix={`${String.fromCharCode(65 + name)}: `}
                                />
                              </Form.Item>
                              {fields.length > 2 && (
                                <Button
                                  type="text"
                                  danger
                                  icon={<DeleteOutlined />}
                                  onClick={() => remove(name)}
                                />
                              )}
                            </Space>
                          )}
                        </div>
                      ))}
                      <Form.Item style={{ marginBottom: 0 }}>
                        <Button
                          type="dashed"
                          onClick={() => add()}
                          block
                          icon={<PlusOutlined />}
                        >
                          Add Answer
                        </Button>
                      </Form.Item>
                    </div>
                  )}
                </Form.List>
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  block
                  size="large"
                  loading={savingQuestion}
                  disabled={uploading || savingQuestion}
                >
                  SAVE QUESTION TO BANK
                </Button>
              </Form.Item>
            </Form>

            {/* Danh sách câu hỏi đã soạn */}
            <Divider />
            <div className="admin-questions-list">
              <h4>SAVED QUESTIONS:</h4>
              {loadingQuestions ? (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <Button type="text" loading>
                    Loading...
                  </Button>
                </div>
              ) : questions.length > 0 ? (
                <List
                  dataSource={questions}
                  renderItem={(item) => (
                    <List.Item
                      actions={[
                        <Button
                          key="delete"
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => handleDeleteQuestion(item.id)}
                        >
                          Delete
                        </Button>
                      ]}
                    >
                      <List.Item.Meta
                        title={`Q${item.id}: ${item.content || item.text}`}
                        description={
                          <Space>
                            {item.hasImage && <span>📷 Has image</span>}
                            <span>{item.options?.length || 0} answers</span>
                          </Space>
                        }
                      />
                    </List.Item>
                  )}
                />
              ) : (
                <div style={{ textAlign: 'center', padding: '20px', color: '#8c8c8c' }}>
                  <p>No questions yet. Create your first question!</p>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Footer: Nút bắt đầu vào họp */}
        <div className="admin-footer">
          <Button
            type="primary"
            size="large"
            block
            onClick={handleStartMeeting}
            disabled={!meetingResult}
            className="admin-start-meeting-button"
          >
            START MEETING AS HOST
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
