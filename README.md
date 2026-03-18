# 🎮 Creature Caravan - Board Game

Trò chơi chiến lược trên bàn cờ thú vị với cơ chế xúc xắc, trao đổi tài nguyên, và 30 lá bài đặc biệt!

## 🚀 Cách Chạy Game

**V2 - Giao diện Fullscreen + Multiplayer (2-5 người)**

1. **Mở file `index.html` trong trình duyệt web** (Chrome, Firefox, Safari, Edge)
   - Không cần cài đặt thêm gì!
   - Không cần kết nối internet!
   - Chơi hoàn toàn offline

2. **Double-click file hoặc drag vào browser**
3. **Chọn số người chơi, sau đó chơi!**

## 📋 Cách Chơi

### Mục Tiêu
- **Chạy từ cột 0 đến cột 30 (30x6 bàn cờ)** trước tiên để thắng
- **Tích lũy điểm số từ 30 lá bài đặt lên sân**
- **Quản lý bánh mì 🍞 và tiền 💰 thông minh**

### Chế Độ Chơi
- 👤 **1 Người chơi** (con người) vs 🤖 Bot AI (1-4 bots)
- **Chế độ Offline** - chỉ có thể chơi offline (online khóa)
- **Hỗ trợ 2-5 người chơi** trong 1 trò chơi

### Các Yếu Tố Chính

#### 🗺️ Bản Đồ (6x30)
- Bản đồ **6 hàng, 30 cột**
- Mỗi người chọn 1 hàng để bắt đầu
- Các loại ô:
  - 🌾 **Đồng bằng**: Trung lập
  - ⛰️ **Núi**: Địa hình khó
  - 💧 **Hồ**: Vùng nước
  - 🏰 **Lâu đài**: Điểm chiến lược
  - ☁️ **Mây**: Bí ẩn
- 🏁 **Cột 1**: Điểm xuất phát
- 🎯 **Cột 30**: Đích đến (người đến trước thắng)

#### 🎲 Xúc Xắc (Dice)
- Mỗi lượt chơi, roll **4 xúc xắc**
- Mỗi xúc xắc cho số điểm từ **1-6**
- **Mỗi lượt chỉ roll 1 lần**
- **Mỗi xúc xắc chỉ dùng 1 lần** (hoặc vào trao đổi, hoặc chơi lá bài)
- Bảng Trao Đổi:
  - **1 điểm**: Bốc 1 lá bài ngẫu nhiên
  - **2 điểm**: Vào Cửa Hàng (khóa chưa code)
  - **3 điểm**: Bốc 3 lá, chọn 1 lá lên tay
  - **4 điểm**: Di chuyển +1 ô
  - **5 điểm**: Nhận +2 bánh mì 🍞
  - **6 điểm**: Nhận +1 tiền 💰

#### 💰 Tài Nguyên (Resources)
- **Bánh mì (🍞)**: Dùng để chơi lá bài
- **Tiền (💰)**: Dùng để chơi lá bài nâng cao

#### 🃏 Lá Bài (Cards) - 30 Loại Khác Nhau
- Có 30 loại lá bài, mỗi loại có:
  - **Chi phí**: X bánh mì 🍞 + Y tiền 💰 (tối đa 10 mỗi loại)
  - **Điều kiện**: Xúc xắc tối thiểu cần để kích hoạt
  - **Hiệu ứng**: 
    - Di chuyển (+1 đến +5 ô)
    - Nhận tài nguyên (bánh mì/tiền)
    - Reroll xúc xắc
  - **Điểm**: Điểm số khi kết thúc game (3-19 pts)

#### 💰 Tài Nguyên (Resources)
- **Bánh mì 🍞**: Dùng để chơi lá bài (chi phí)
- **Tiền 💰**: Dùng để chơi lá bài cao cấp

## 🐛 Ghi Chú

- Game hoàn toàn offline - không cần mạng
- Sử dụng localStorage nếu muốn lưu tiến độ (có thể thêm sau)
- Hỗ trợ desktop và mobile responsive
- Code sạch sẽ, dễ mở rộng
- **V2**: Fullscreen UI, 30 lá bài, 2-5 người chơi, position selection

## 📝 Các Tính Năng Đã Có

✅ Bản đồ 6x30 ô  
✅ Hệ thống xúc xắc (1-6)  
✅ 30 lá bài độc lập với hiệu ứng đa dạng  
✅ Trao đổi tài nguyên (1-6 điểm)  
✅ Hệ thống điểm số  
✅ AI Bot cấp trung bình  
✅ Giao diện fullscreen responsive  
✅ Chọn vị trí bắt đầu  
✅ Giao diện di chuyển với mũi tên  
✅ Hỗ trợ 2-5 người chơi  
✅ Startup screen  

## 🚀 Tính Năng Có Thể Thêm (Future)

- 🌐 Chơi Online với bạn bè (WebSocket)
- 🎵 Âm thanh & nhạc nền
- 🎨 Nhiều theme khác nhau (Dark/Light/Colorful)
- 💾 Lưu game & Replay
- 🏅 Achievements & Leaderboard
- 🤖 Nhiều độ khó AI (Easy/Medium/Hard)
- 🛒 Cửa hàng (shop) functionality
- 📊 Statistics & Analytics

## 📝 Lịch Sử Cập Nhật

### V2 (15/03/2026)
- ✅ Rewrite UI - Fullscreen responsive
- ✅ Thêm 10 lá bài mới (tổng 30)
- ✅ Startup screen
- ✅ Position selection
- ✅ Hỗ trợ 2-5 người chơi
- ✅ Giao diện di chuyển mũi tên
- ✅ Bảng trao đổi cải tiến

### V1 (14/03/2026)
- ✅ Game mechanics cơ bản
- ✅ 20 lá bài
- ✅ AI Bot đơn giản

---

**Chúc bạn chơi zui! 🎮✨**

Made with ❤️ - Pure HTML/CSS/JavaScript

