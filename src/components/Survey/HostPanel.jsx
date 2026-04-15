import { useState, useEffect } from 'react';
import { Tabs, Button, message, Progress, Space, List, Typography, Spin, Empty, Form, Input, Select, Upload, Card, Avatar, Badge, Collapse, Popconfirm } from 'antd';
import { PlayCircleOutlined, PlusOutlined, UploadOutlined, UserOutlined, CopyOutlined, ShareAltOutlined, DeleteOutlined, RocketOutlined } from '@ant-design/icons';
import axios from 'axios';
import { useSurvey, useImageUpload } from '../../hooks';
import { uploadImage as uploadImageApi } from '../../services/api';
import { MESSAGES, QUESTION_TYPES, QUESTION_TYPE_LABELS, TAB_KEYS, API_CONFIG } from '../../utils';
import { copyToClipboard, formatTimeAgo, getProxyImageUrl } from '../../utils/helpers';
import './HostPanel.scss';

const { Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

/**
 * HostPanel Component
 * Component dành cho Host để phát động survey, tạo câu hỏi, xem kết quả và quản lý participants
 */
const HostPanel = ({ meetingId, zoomMeetingNumber, meetingPassword, stats, participants = [], onStartSurvey }) => {
  const [activeTab, setActiveTab] = useState(TAB_KEYS.QUESTIONS);
  const [questionForm] = Form.useForm();
  const [questionType, setQuestionType] = useState(QUESTION_TYPES.SINGLE_CHOICE);
  const [optionImages, setOptionImages] = useState({});
  const [pollStats, setPollStats] = useState([]);
  const [loadingPollStats, setLoadingPollStats] = useState(false);

  // Use custom hooks - Use zoomMeetingNumber for API calls
  const { questions, loading: loadingQuestions, saving: savingQuestion, createQuestion: createQuestionApi, deleteQuestion: deleteQuestionApi } = useSurvey(zoomMeetingNumber || meetingId);
  const { imageUrl, uploading, uploadImage, setImageUrl } = useImageUpload();

  /**
   * Handle start survey
   */
  const handleStartSurvey = (question) => {
    if (!onStartSurvey) {
      message.error(MESSAGES.ERROR_MISSING_CALLBACK);
      return;
    }

    const targetMeetingId = zoomMeetingNumber || meetingId;
    if (!targetMeetingId) {
      message.error(MESSAGES.ERROR_MISSING_MEETING_ID);
      return;
    }

    // Format question data to send via socket
    const questionData = {
      meeting_id: targetMeetingId,
      question_id: question.id,
      text: question.content || question.text,
      type: question.type || QUESTION_TYPES.SINGLE_CHOICE,
      options: question.options.map((opt, index) => ({
        id: opt.id || index + 1,
        label: opt.label,
        image_url: opt.image_url || null,
      })),
      image_url: question.image_url || null,
    };

    onStartSurvey(questionData);
    setActiveTab(TAB_KEYS.RESULTS);
  };

  /**
   * Handle launch live poll via SSE
   */
  const handleLaunchLivePoll = async (question) => {
    try {
      const targetMeetingId = zoomMeetingNumber || meetingId;
      if (!targetMeetingId) {
        message.error(MESSAGES.ERROR_MISSING_MEETING_ID);
        return;
      }

      await axios.post(`${API_CONFIG.BASE_URL}/api/poll/launch`, {
        meetingId: targetMeetingId,
        surveyId: question.id,
      });
      message.success('Live Poll Launched!');
    } catch (error) {
      console.error('Launch Live Poll error:', error.response?.data || error.message);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to launch live poll';
      message.error(`Failed to launch live poll: ${errorMsg}`);
    }
  };

  /**
   * Fetch all poll results for this meeting
   */
  const fetchPollResults = async () => {
    if (!meetingId && !zoomMeetingNumber) return;
    setLoadingPollStats(true);
    try {
      const targetMeetingId = zoomMeetingNumber || meetingId;
      const results = await Promise.all(
        questions.map(async (q) => {
          try {
            const resp = await axios.get(`${API_CONFIG.BASE_URL}/api/poll/results`, {
              params: { meetingId: targetMeetingId, questionId: q.id }
            });
            return {
              question_id: q.id,
              question_text: q.content || q.text,
              stats: resp.data.data
            };
          } catch (e) {
            return null;
          }
        })
      );
      setPollStats(results.filter(r => r !== null));
    } catch (error) {
      console.error('Fetch poll results error:', error);
    } finally {
      setLoadingPollStats(false);
    }
  };

  /**
   * Effect to fetch poll results when tab changes
   */
  useEffect(() => {
    if (activeTab === TAB_KEYS.POLL_RESULTS) {
      fetchPollResults();
    }
  }, [activeTab, questions]);

  /**
   * Handle image upload for question
   */
  const handleImageUpload = async (file) => {
    if (questionType === QUESTION_TYPES.IMAGE_CHOICE) return false;
    await uploadImage(file);
    return false;
  };

  /**
   * Handle remove question image
   */
  const handleRemoveImage = () => {
    setImageUrl(null);
    questionForm.setFieldsValue({ image: null });
  };

  /**
   * Handle option image upload
   */
  const handleOptionImageUpload = async (file, optionIndex) => {
    try {
      const url = await uploadImageApi(file);
      if (url) {
        setOptionImages(prev => ({
          ...prev,
          [optionIndex]: url,
        }));
        message.success(`Image uploaded for answer ${String.fromCharCode(65 + optionIndex)} successfully`);
      }
      return false;
    } catch (error) {
      message.error(MESSAGES.ERROR_UPLOADING_IMAGE);
      return false;
    }
  };

  /**
   * Handle remove option image
   */
  const handleRemoveOptionImage = (optionIndex) => {
    setOptionImages(prev => {
      const updated = { ...prev };
      delete updated[optionIndex];
      return updated;
    });
  };

  /**
   * Handle create question
   */
  const handleCreateQuestion = async (values) => {
    const { questionText, questionType, options } = values;

    if (!options || options.length < 2) {
      message.error(MESSAGES.VALIDATION_OPTIONS_REQUIRED);
      return;
    }

    if (values.image && !imageUrl) {
      message.warning('Please wait for image upload to complete before saving');
      return;
    }

    if (questionType === QUESTION_TYPES.IMAGE_CHOICE) {
      const missingImages = options.filter((opt, index) => !optionImages[index]);
      if (missingImages.length > 0) {
        message.error(MESSAGES.VALIDATION_OPTION_IMAGE_REQUIRED);
        return;
      }
    }

    const formattedOptions = options
      .map((opt, index) => {
        const label = questionType === QUESTION_TYPES.IMAGE_CHOICE
          ? (opt.label || `Option ${String.fromCharCode(65 + index)}`)
          : (opt.label && opt.label.trim());

        if (!label && questionType !== QUESTION_TYPES.IMAGE_CHOICE) return null;

        return {
          label: typeof label === 'string' ? label.trim() : label,
          image_url: questionType === QUESTION_TYPES.IMAGE_CHOICE ? (optionImages[index] || null) : null,
        };
      })
      .filter(opt => opt !== null);

    if (formattedOptions.length < 2) {
      message.error('Must have at least 2 valid answers');
      return;
    }

    const questionData = {
      content: questionText.trim(),
      image_url: imageUrl || null,
      meeting_id: zoomMeetingNumber || meetingId,
      type: questionType || QUESTION_TYPES.SINGLE_CHOICE,
      options: formattedOptions,
    };

    const success = await createQuestionApi(questionData);

    if (success) {
      questionForm.resetFields();
      setImageUrl(null);
      setOptionImages({});
      setQuestionType(QUESTION_TYPES.SINGLE_CHOICE);
      setActiveTab(TAB_KEYS.QUESTIONS);
    }
  };

  /**
   * Copy meeting info to clipboard
   */
  const handleCopyMeetingInfo = async () => {
    if (!zoomMeetingNumber) {
      message.error('Zoom Meeting Number not available');
      return;
    }
    const meetingInfo = `Meeting ID: ${zoomMeetingNumber}\nPassword: ${meetingPassword || 'None'}`;
    const success = await copyToClipboard(meetingInfo);
    if (success) {
      message.success('Meeting info copied!');
    } else {
      message.error('Cannot copy. Please try again.');
    }
  };

  /**
   * Share meeting info
   */
  const handleShareMeeting = () => {
    if (!zoomMeetingNumber) {
      message.error('Zoom Meeting Number not available');
      return;
    }
    const meetingInfo = `Join meeting:\nMeeting ID: ${zoomMeetingNumber}\nPassword: ${meetingPassword || 'None'}`;

    if (navigator.share) {
      navigator.share({
        title: 'Meeting Information',
        text: meetingInfo,
      }).catch(() => {
        handleCopyMeetingInfo();
      });
    } else {
      handleCopyMeetingInfo();
    }
  };

  /**
   * Handle delete question
   */
  const handleDeleteQuestion = async (questionId) => {
    await deleteQuestionApi(questionId);
  };

  const getTotalVotes = (questionStats) => {
    if (!questionStats || !questionStats.stats) return 0;
    return questionStats.stats.reduce((total, item) => total + (item.vote_count || 0), 0);
  };

  const getVotePercentage = (voteCount, totalVotes) => {
    if (totalVotes === 0) return 0;
    return Math.round((voteCount / totalVotes) * 100);
  };

  const tabItems = [
    {
      key: TAB_KEYS.QUESTIONS,
      label: 'Question Management',
      children: (
        <div className="host-panel-questions">
          {loadingQuestions ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <Spin size="large" />
              <div style={{ marginTop: 16 }}>
                <Text type="secondary">Loading questions list...</Text>
              </div>
            </div>
          ) : questions.length > 0 ? (
            <List
              dataSource={questions}
              split={false}
              renderItem={(question, index) => (
                <Card
                  size="small"
                  className="question-card"
                  style={{ marginBottom: 16 }}
                  actions={[
                    <Button
                      type="text"
                      size="small"
                      icon={<RocketOutlined />}
                      className="btn-launch-poll-text"
                      onClick={() => handleLaunchLivePoll(question)}
                    >
                      Launch Poll
                    </Button>,
                    <Button
                      type="text"
                      size="small"
                      icon={<PlayCircleOutlined />}
                      onClick={() => handleStartSurvey(question)}
                    >
                      Survey
                    </Button>,
                    <Popconfirm
                      title="Delete Question?"
                      onConfirm={() => handleDeleteQuestion(question.id)}
                      okText="Delete"
                      cancelText="Cancel"
                      okButtonProps={{ danger: true }}
                    >
                      <Button
                        type="text"
                        danger
                        size="small"
                        icon={<DeleteOutlined />}
                      >
                        Delete
                      </Button>
                    </Popconfirm>
                  ]}
                >
                  <Card.Meta
                    title={
                      <div className="card-header">
                        <Badge count={index + 1} style={{ backgroundColor: '#f5222d', marginRight: 8 }} />
                        <Text strong>{question.content || question.text}</Text>
                      </div>
                    }
                    description={
                      <div className="card-content">
                        <div className="question-tags">
                          {question.type === QUESTION_TYPES.MULTIPLE_CHOICE && <Badge status="processing" text="Multiple" />}
                          {question.type === QUESTION_TYPES.IMAGE_CHOICE && <Badge status="warning" text="Images" />}
                          {(!question.type || question.type === QUESTION_TYPES.SINGLE_CHOICE) && <Badge status="default" text="Single" />}
                          <Text type="secondary" style={{ marginLeft: 8 }}>{question.options?.length || 0} options</Text>
                        </div>
                      </div>
                    }
                  />
                </Card>
              )}
            />
          ) : (
            <Empty
              description="No questions yet"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            >
              <Text type="secondary">
                Create new question from "Create Question" tab
              </Text>
            </Empty>
          )}
        </div>
      ),
    },
    {
      key: TAB_KEYS.RESULTS,
      label: 'Survey Results',
      children: (
        <div className="host-panel-results">
          {stats && stats.length > 0 ? (
            <Collapse
              items={stats.map((questionStats, index) => {
                const totalVotes = getTotalVotes(questionStats);
                return {
                  key: questionStats.question_id || index,
                  label: (
                    <div>
                      <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                        {questionStats.question_text || `Question ${questionStats.question_id}`}
                      </div>
                      <div style={{ fontSize: '12px', color: '#8c8c8c' }}>
                        Total votes: {totalVotes}
                      </div>
                    </div>
                  ),
                  children: (
                    <div className="results-list">
                      {questionStats.stats && questionStats.stats.map((item, idx) => {
                        const percentage = getVotePercentage(item.vote_count || 0, totalVotes);
                        const voteLabel = item.vote_count === 1 ? 'user' : 'users';
                        return (
                          <div key={item.option_id || idx} className="result-item">
                            <div className="result-label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <span className="result-option-label">{item.label}</span>
                              <span className="result-count">
                                {item.vote_count || 0} {voteLabel} ({percentage}%)
                              </span>
                            </div>
                            <Progress
                              percent={percentage}
                              showInfo={false}
                              strokeColor="#1890ff"
                              size="small"
                            />
                          </div>
                        );
                      })}
                    </div>
                  ),
                };
              })}
              defaultActiveKey={stats.length > 0 ? [stats[0].question_id] : []}
            />
          ) : (
            <div className="results-empty">
              <Empty
                description="No results yet"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              >
                <Text type="secondary">
                  Start a survey to see results
                </Text>
              </Empty>
            </div>
          )}
        </div>
      ),
    },
    {
      key: TAB_KEYS.POLL_RESULTS,
      label: 'Poll Results',
      children: (
        <div className="host-panel-results">
          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              size="small"
              icon={<PlayCircleOutlined rotate={-90} />}
              onClick={fetchPollResults}
              loading={loadingPollStats}
            >
              Refresh Results
            </Button>
          </div>
          {pollStats.length > 0 ? (
            <Collapse
              items={pollStats.map((item) => ({
                key: item.question_id,
                label: (
                  <div style={{ fontWeight: 600 }}>{item.question_text}</div>
                ),
                children: (
                  <div className="results-list">
                    {item.stats.map((opt) => {
                      const total = item.stats.reduce((acc, current) => acc + current.vote_count, 0);
                      const percent = total > 0 ? Math.round((opt.vote_count / total) * 100) : 0;
                      return (
                        <div key={opt.option_id} className="result-item">
                          <div className="result-label" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                            <Text size="small">{opt.label}</Text>
                            <Text size="small" strong>{opt.vote_count} votes ({percent}%)</Text>
                          </div>
                          <Progress percent={percent} showInfo={false} size="small" strokeColor="#722ed1" />
                        </div>
                      );
                    })}
                  </div>
                )
              }))}
            />
          ) : (
            <Empty description="No poll data yet. Launch a poll to begin!" />
          )}
        </div>
      )
    },
    {
      key: TAB_KEYS.CREATE,
      label: 'Create Question',
      children: (
        <div className="host-panel-create-question">
          <Form
            form={questionForm}
            layout="vertical"
            onFinish={handleCreateQuestion}
            autoComplete="off"
          >
            <Form.Item
              label="Question Text"
              name="questionText"
              rules={[{ required: true, message: 'Please enter the question text' }]}
            >
              <TextArea
                rows={3}
                placeholder="What do you think about this feature?"
                maxLength={500}
                showCount
              />
            </Form.Item>

            <Form.Item
              label="Type"
              name="questionType"
              initialValue={QUESTION_TYPES.SINGLE_CHOICE}
              rules={[{ required: true, message: 'Please select the question type' }]}
            >
              <Select
                size="small"
                placeholder="Select question type"
                onChange={(value) => {
                  setQuestionType(value);
                  if (value !== QUESTION_TYPES.IMAGE_CHOICE) {
                    setOptionImages({});
                  } else {
                    setImageUrl(null);
                    questionForm.setFieldsValue({ image: null });
                  }
                }}
              >
                <Option value={QUESTION_TYPES.SINGLE_CHOICE}>{QUESTION_TYPE_LABELS[QUESTION_TYPES.SINGLE_CHOICE]}</Option>
                <Option value={QUESTION_TYPES.MULTIPLE_CHOICE}>{QUESTION_TYPE_LABELS[QUESTION_TYPES.MULTIPLE_CHOICE]}</Option>
                <Option value={QUESTION_TYPES.IMAGE_CHOICE}>{QUESTION_TYPE_LABELS[QUESTION_TYPES.IMAGE_CHOICE]}</Option>
              </Select>
            </Form.Item>

            {questionType !== QUESTION_TYPES.IMAGE_CHOICE && (
              <Form.Item label="Illustration Image" name="image">
                <Upload
                  beforeUpload={handleImageUpload}
                  onRemove={handleRemoveImage}
                  maxCount={1}
                  accept="image/*"
                  listType="picture-card"
                >
                  {!imageUrl && (
                    <div>
                      <UploadOutlined />
                      <div style={{ marginTop: 8 }}>Upload</div>
                    </div>
                  )}
                </Upload>
                {imageUrl && (
                  <div style={{ marginTop: 8 }}>
                    <img src={getProxyImageUrl(imageUrl)} crossOrigin="anonymous" alt="Preview" style={{ maxWidth: '100%', maxHeight: 100, borderRadius: 4 }} />
                    <Button
                      type="link"
                      danger
                      size="small"
                      onClick={handleRemoveImage}
                      style={{ marginTop: 4 }}
                    >
                      Delete Image
                    </Button>
                  </div>
                )}
              </Form.Item>
            )}

            <Form.Item label="Answers" required>
              <Form.List name="options">
                {(fields, { add, remove }) => (
                  <div>
                    {fields.map(({ key, name, ...restField }) => (
                      <div key={key} style={{ marginBottom: 16, padding: '12px', border: '1px solid #f0f0f0', borderRadius: '4px', backgroundColor: '#fff' }}>
                        {questionType === QUESTION_TYPES.IMAGE_CHOICE ? (
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                              <Text strong>{String.fromCharCode(65 + name)}. Image answer</Text>
                              {fields.length > 2 && (
                                <Button
                                  type="text"
                                  danger
                                  size="small"
                                  onClick={() => {
                                    remove(name);
                                    handleRemoveOptionImage(name);
                                  }}
                                >
                                  Delete
                                </Button>
                              )}
                            </div>
                            <Form.Item
                              {...restField}
                              name={[name, 'label']}
                              hidden
                              initialValue={`Option ${String.fromCharCode(65 + name)}`}
                            >
                              <Input />
                            </Form.Item>
                          </div>
                        ) : (
                          <Space
                            style={{ display: 'flex', marginBottom: 8 }}
                            align="baseline"
                          >
                            <Form.Item
                              {...restField}
                              name={[name, 'label']}
                              rules={[{ required: true, message: 'Please enter an answer' }]}
                              style={{ flex: 1, marginBottom: 0 }}
                            >
                              <Input
                                placeholder={`Answer ${String.fromCharCode(65 + name)}`}
                                maxLength={200}
                                size="small"
                                prefix={`${String.fromCharCode(65 + name)}: `}
                              />
                            </Form.Item>
                            {fields.length > 2 && (
                              <Button
                                type="text"
                                danger
                                size="small"
                                onClick={() => {
                                  remove(name);
                                  handleRemoveOptionImage(name);
                                }}
                              >
                                Delete
                              </Button>
                            )}
                          </Space>
                        )}

                        {questionType === QUESTION_TYPES.IMAGE_CHOICE && (
                          <div style={{ marginTop: 8 }}>
                            {!optionImages[name] ? (
                              <Upload
                                beforeUpload={(file) => handleOptionImageUpload(file, name)}
                                maxCount={1}
                                accept="image/*"
                                showUploadList={false}
                              >
                                <Button size="small" icon={<UploadOutlined />} loading={uploading}>
                                  Upload image {String.fromCharCode(65 + name)}
                                </Button>
                              </Upload>
                            ) : (
                              <div>
                                <div style={{ marginBottom: 4 }}>
                                  <img
                                    src={getProxyImageUrl(optionImages[name])}
                                    crossOrigin="anonymous"
                                    alt={`Option ${String.fromCharCode(65 + name)}`}
                                    style={{
                                      maxWidth: '100px',
                                      maxHeight: '100px',
                                      borderRadius: 4,
                                      objectFit: 'cover'
                                    }}
                                  />
                                </div>
                                <Button
                                  type="link"
                                  danger
                                  size="small"
                                  onClick={() => handleRemoveOptionImage(name)}
                                >
                                  Remove Image
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                    <Form.Item style={{ marginBottom: 0 }}>
                      <Button
                        type="dashed"
                        onClick={() => add()}
                        block
                        icon={<PlusOutlined />}
                        size="small"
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
                loading={savingQuestion || uploading}
                disabled={uploading}
              >
                Save Question
              </Button>
            </Form.Item>
          </Form>
        </div>
      ),
    },
  ];

  return (
    <div className="host-panel">
      <div className="host-panel-share-section">
        <Space direction="vertical" style={{ width: '100%' }} size="small">
          <Button
            type="default"
            icon={<CopyOutlined />}
            onClick={handleCopyMeetingInfo}
            block
            size="small"
          >
            Copy Meeting Info
          </Button>
          <Button
            type="primary"
            icon={<ShareAltOutlined />}
            onClick={handleShareMeeting}
            block
            size="small"
          >
            Share to Chat
          </Button>
        </Space>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        size="small"
        className="host-panel-tabs"
        items={tabItems}
      />
    </div>
  );
};

export default HostPanel;
