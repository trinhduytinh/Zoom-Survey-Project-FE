import axios from 'axios';

// 1. Tạo instance axios với cấu hình mặc định
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000', // Lấy từ file .env
    headers: {
        'Content-Type': 'application/json',
    },
});

// 2. API lấy chi tiết meeting (bao gồm Zoom Meeting Number)
export const getMeetingDetails = async (meetingId) => {
    try {
        const response = await api.get(`/api/meetings/${meetingId}`);
        return response.data;
    } catch (error) {
        console.error("Error fetching meeting details:", error);
        throw error;
    }
};

// 3. API lấy chữ ký (Signature) để join Zoom
// Input: meetingNumber (string), role (0: User, 1: Host)
export const getMeetingSignature = async (meetingNumber, role = 0) => {
    try {
        const response = await api.post('/api/meetings/signature', {
            meetingNumber,
            role
        });
        return response.data.signature;
    } catch (error) {
        console.error("Error fetching signature:", error);
        throw error;
    }
};

// 4. API Upload ảnh lên Localstack
// Input: File object (từ input type="file")
export const uploadImage = async (file) => {
    try {
        const formData = new FormData();
        formData.append('image', file); // Key 'image' phải khớp với multer bên backend

        const response = await api.post('/api/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data', // Bắt buộc khi upload file
            },
        });

        const imageUrl = response.data.data.url;
        return imageUrl; // Trả về link ảnh S3 (backend trả về { success, message, data: { url } })
    } catch (error) {
        console.error("[API] Error uploading image:", error);
        throw error;
    }
};

// 5. API Tạo cuộc họp (Dành cho Host - dùng sau này)
export const createMeeting = async (topic, startTime, hostName, hostEmail, hostId = null) => {
    try {
        const response = await api.post('/api/meetings', {
            topic,
            start_time: startTime,
            host_id: hostId,
            host_name: hostName,
            host_email: hostEmail
        });
        return response.data;
    } catch (error) {
        console.error("Error creating meeting:", error);
        throw error;
    }
};

// 5.1 API Kiểm tra vai trò user (Host hay Participant)
// Input: meetingId (DB ID hoặc Zoom Meeting Number), userEmail
export const checkUserRole = async (meetingId, userEmail) => {
    try {
        const response = await api.post('/api/meetings/check-role', {
            meetingId,
            userEmail
        });
        return response.data; // { success, isHost, role, meeting }
    } catch (error) {
        console.error("Error checking user role:", error);
        throw error;
    }
};

// 5. API Tạo câu hỏi khảo sát
// Input: { content, image_url?, meeting_id?, type?, options: [{ label }] }
export const createQuestion = async (questionData) => {
    try {
        const response = await api.post('/api/surveys/questions', questionData);
        return response.data;
    } catch (error) {
        console.error("Error creating question:", error);
        throw error;
    }
};

// 6. API Lấy danh sách câu hỏi
// Input: meeting_id? (optional query param)
export const getQuestions = async (meetingId = null) => {
    try {
        // Nếu không có meetingId, không gọi API (trả về empty)
        if (!meetingId || meetingId === 'null' || meetingId === 'undefined') {
            console.log('[API] No meetingId provided, returning empty');
            return { success: true, data: [], count: 0 };
        }

        console.log('[API] Getting questions for meetingId:', meetingId);
        const params = { meeting_id: String(meetingId).trim() };
        const response = await api.get('/api/surveys/questions', { params });
        console.log('[API] getQuestions response:', response.data);
        return response.data;
    } catch (error) {
        console.error("[API] Error getting questions:", error);
        throw error;
    }
};

// 7. API Xóa câu hỏi
export const deleteQuestion = async (questionId) => {
    try {
        const response = await api.delete(`/api/surveys/questions/${questionId}`);
        return response.data;
    } catch (error) {
        console.error("Error deleting question:", error);
        throw error;
    }
};

export default api;