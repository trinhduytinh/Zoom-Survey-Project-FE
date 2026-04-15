import { useState } from 'react';
import { Card, Form, Input, Button, Divider, message, Space } from 'antd';
import { useNavigate } from 'react-router-dom';
import { checkUserRole } from '../services/api';
import { MESSAGES } from '../utils';
import './Dashboard.scss';

const Dashboard = () => {
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  /**
   * Handle user submit JOIN NOW form
   */
  const handleJoinMeeting = async (values) => {
    const { meetingId, userName, password, userEmail } = values;

    try {
      setLoading(true);

      // Call API to check role
      const roleData = await checkUserRole(meetingId, userEmail || '');

      // Navigate to /meeting with state
      navigate('/meeting', {
        state: {
          meetingId: meetingId.toString(),
          password: password || '',
          userName: userName,
          role: roleData.role,
        },
      });

    } catch (error) {
      message.error(MESSAGES.ERROR_MEETING_NOT_FOUND);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle host click create new meeting
   */
  const handleCreateMeeting = () => {
    navigate('/admin');
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-content">
        {/* Section 1: Join Meeting Form */}
        <Card className="dashboard-join-card">
          <h2 className="dashboard-card-title">{MESSAGES.LABEL_JOIN_MEETING}</h2>

          <Form
            form={form}
            layout="vertical"
            onFinish={handleJoinMeeting}
            autoComplete="off"
            className="dashboard-form"
          >
            <Form.Item
              label="Meeting ID"
              name="meetingId"
              rules={[
                { required: true, message: MESSAGES.VALIDATION_MEETING_ID_REQUIRED },
                { pattern: /^\d+$/, message: MESSAGES.VALIDATION_MEETING_ID_NUMBER },
              ]}
            >
              <Input
                placeholder={MESSAGES.PLACEHOLDER_MEETING_ID}
                size="large"
                className="dashboard-input"
              />
            </Form.Item>

            <Form.Item
              label={MESSAGES.LABEL_YOUR_NAME}
              name="userName"
              rules={[
                { required: true, message: MESSAGES.VALIDATION_NAME_REQUIRED },
                { min: 2, message: MESSAGES.VALIDATION_NAME_MIN_LENGTH },
              ]}
            >
              <Input
                placeholder={MESSAGES.PLACEHOLDER_YOUR_NAME}
                size="large"
                className="dashboard-input"
              />
            </Form.Item>

            <Form.Item
              label={MESSAGES.LABEL_EMAIL_OPTIONAL}
              name="userEmail"
              extra={MESSAGES.INFO_EMAIL_FOR_HOST}
              rules={[
                { type: 'email', message: MESSAGES.VALIDATION_INVALID_EMAIL },
              ]}
            >
              <Input
                placeholder={MESSAGES.PLACEHOLDER_EMAIL}
                size="large"
                className="dashboard-input"
                type="email"
              />
            </Form.Item>

            <Form.Item
              label={MESSAGES.LABEL_PASSWORD}
              name="password"
            >
              <Input.Password
                placeholder={MESSAGES.PLACEHOLDER_PASSWORD}
                size="large"
                className="dashboard-input"
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                block
                loading={loading}
                className="dashboard-join-button"
              >
                {MESSAGES.ACTION_JOIN_NOW}
              </Button>
            </Form.Item>
          </Form>
        </Card>

        {/* Divider */}
        <div className="dashboard-divider">
          <Divider>OR</Divider>
        </div>

        {/* Section 2: Create New Meeting & History Buttons */}
        <Card className="dashboard-create-card">
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Button
              type="default"
              size="large"
              block
              onClick={handleCreateMeeting}
              className="dashboard-create-button"
            >
              {MESSAGES.ACTION_CREATE_MEETING}
            </Button>
            <Button
              type="link"
              size="large"
              block
              onClick={() => navigate('/recordings')}
              className="dashboard-history-button"
            >
              View Recording History
            </Button>
          </Space>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;

