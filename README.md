# SpeakMate AI — MVP starter

## 1. Yêu cầu
- Node.js 18 trở lên
- Gemini API key
- Chrome hoặc trình duyệt hỗ trợ Web Speech API để dùng micro (nhập văn bản vẫn hoạt động nếu không có).

## 2. Cài đặt
1. Giải nén thư mục.
2. Mở terminal tại thư mục `speakmate-ai`.
3. Tạo file `.env` bằng cách sao chép `.env.example`.
4. Điền API key vào `GEMINI_API_KEY` trong `.env`.
5. Chạy:
   ```bash
   npm start
   ```
6. Mở `http://localhost:3000`.

Không đưa file `.env` lên GitHub hoặc gửi công khai.

## 3. Những gì MVP hiện có
- Chọn Beginner / Basic.
- Bốn chủ đề: My Family, Daily Routines, Food & Drinks, School & Hobbies.
- Nhập văn bản hoặc dùng Speech-to-Text nếu trình duyệt hỗ trợ.
- Gemini sửa câu, giải thích tiếng Việt, gợi ý câu tiếp theo.
- Text-to-Speech đọc câu hỏi.
- Lưu số buổi, số câu và điểm luyện tập bằng LocalStorage.

## 4. Giới hạn hiện tại
- Chưa có tài khoản và đồng bộ giữa các thiết bị.
- Web Speech API có mức hỗ trợ khác nhau giữa trình duyệt và thiết bị.
- Transcript không đủ để chấm phát âm; MVP chưa chấm phát âm chuyên sâu.
- Điểm 1–10 là phản hồi luyện tập do AI tạo, không phải chứng chỉ trình độ.
- Cần kiểm tra model/API availability và quota của Gemini tại thời điểm chạy.

## 5. Cấu trúc
```text
speakmate-ai/
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── README.md
└── public/
    ├── index.html
    ├── styles.css
    └── app.js
```

## 6. Việc nhóm cần làm tiếp
1. Chạy thử trên máy tính.
2. Kiểm tra câu trả lời mẫu đúng/sai và ghi lại kết quả.
3. Thử micro trên điện thoại.
4. Bổ sung thêm bộ câu hỏi do nhóm tự biên soạn.
5. Ghi nhận số liệu thử nghiệm thực tế, không dùng số liệu minh họa trong báo cáo.
