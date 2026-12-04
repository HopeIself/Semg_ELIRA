<template>
    <div class="header">
        <img src="../assets/favicon.png" alt="Icon" class="icon" />
        <span class="header-text">UNFT</span>
    </div>
    <div class="headd">忘记密码</div>

    <div class="register-container">
        <form @submit.prevent="handleRegister"> <!-- Prevent default form submission -->
            <div class="captcha-container">
                <div class="input-group1">
                    <input type="text" v-model="email" placeholder="请输入邮箱地址" required />
                </div>
                <div class="input-group1">
                    <input type="text" v-model="captcha" placeholder="请输入验证码" required />
                    <button @click="verifyCaptcha" class="verify-button">获取验证码</button>
                </div>
                <div class="input-group role-group">
                    <label>
                        <input type="radio" value="patient" v-model="role" />
                        我是患者
                    </label>
                    <label>
                        <input type="radio" value="doctor" v-model="role" />
                        我是医生
                    </label>
                    <label>
                        <input type="radio" value="family" v-model="role" />
                        我是家属
                    </label>
                </div>
                <button type="submit" class="register-button">下一步</button>
            </div>
        </form>
    </div>
    <div class="links">
        <router-link to="/Wallet" class="link-item"></router-link>
        <router-link to="/" class="link-item">记得密码 去登陆</router-link>
    </div>
</template>

<script>
import { secureApi } from './session.mjs';
import axios from 'axios'; // 引入 axios

export default {
    data() {
        return {
            email: '', // 用户邮箱
            captcha: '', // 用户输入的验证码
            captchaSent: false, // 用于跟踪验证码是否已发送
            role: '', // 用户身份（患者 / 医生 / 家属）
        };
    },
    methods: {
        async getCaptcha() {
            if (!this.email) {
                alert('请输入邮箱地址');
                return;
            }
            try {
                const response = await axios.post(secureApi("/api/send-captcha", "http://localhost:3000"), {
                    email: this.email,
                });
                alert(response.data.message); // 显示成功消息
                this.captchaSent = true; // 设置验证码已发送标志
            } catch (error) {
                if (error.response) {
                    alert(error.response.data.message); // 显示错误消息
                } else {
                    alert(error.message?.includes('HTTPS') ? error.message : '请检查 HTTPS 后端地址或网络连接，再重试。');
                }
            }
        },
        async handleRegister() {
            if (!this.captchaSent) {
                alert('请先获取验证码。');
                return;
            }
            try {
                const response = await axios.post(secureApi("/api/verify-captcha"), {
                    email: this.email,
                    captcha: this.captcha // 发送验证码进行验证
                });
                alert(response.data.message); // 显示成功消息
                this.$router.push('/ForgotPwd_reset'); // 验证成功后跳转到登录页面
            } catch (error) {
                if (error.response) {
                    alert(error.response.data.message); // 显示错误消息
                } else {
                    alert(error.message?.includes('HTTPS') ? error.message : '请检查 HTTPS 后端地址或网络连接，再重试。');
                }
            }
        }
    }
}
</script>

<style scoped>
.captcha-container {
    display: flex;
    flex-direction: column;
    align-items: center;
}

.input-group1 {
    margin-bottom: 20px;
    /* 增加间距 */
    display: flex;
    align-items: center;
    /* 垂直居中 */
    width: 100%;
}

input[type="text"] {
    padding: 10px;
    border: 1px solid #ccc;
    border-radius: 5px;
    margin-right: 10px;
    /* 输入框与按钮之间的间距 */
    flex: 1;
    /* 使输入框占据剩余空间 */
}

.captcha-button,
.verify-button {
    padding: 10px 15px;
    background-color: #053f5c;
    /* 按钮颜色 */
    color: white;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    transition: background-color 0.3s;
}

.captcha-button:hover,
.verify-button:hover {
    background-color: #042c3c;
    /* 悬停时的颜色 */
}

body {
    font-family: Arial, sans-serif;
    background: linear-gradient(135deg, #74ead5, #abb6e4);
    display: flex;
    justify-content: center;
    align-items: center;
    /* 垂直居中 */
    height: 100vh;
    margin: 0;
    flex-direction: column;
    /* 使内容垂直排列 */
    padding-bottom: 15vh;
}

.header {
    display: flex;
    align-items: center;
    /* 垂直居中 */
    justify-content: center;
    /* 水平居中 */
    margin-bottom: 10px;
    /* 添加底部间距 */
}

.icon {
    width: 80px;
    /* 设置图标宽度 */
    height: 80px;
    /* 设置图标高度 */
    margin-right: 10px;
    /* 图标与文字之间的间距 */
}

.header-text {
    font-size: 50px;
    /* 设置文字大小 */
    color: rgba(16, 16, 16, 1);
    /* 设置文字颜色 */
}

.headd {
    width: 100%;
    /* 使其占满整个宽度 */
    height: 29px;
    color: rgba(16, 16, 16, 1);
    font-size: 14px;
    /* 调整字体大小 */
    text-align: center;
    /* 居中对齐 */
    margin-bottom: 10px;
    /* 添加底部间距 */
    font-family: SourceHanSansSC-regular;
}

.register-container {
    width: 450px;
    /* 增加宽度 */
    padding: 20px;
    background-color: rgba(255, 255, 255, 0.7);
    /* 进一步降低透明度 */
    border: none;
    /* 去除边框 */
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    text-align: center;
    display: flex;
    flex-direction: column;
    /* 垂直排列 */
    justify-content: center;
    /* 垂直居中 */
    border-radius: 0;
    /* 去掉圆角 */
}

.input-group {
    margin-bottom: 20px;
    /* 增加间距 */
    text-align: left;
}

input[type="text"],
input[type="password"] {
    width: 100%;
    padding: 12px;
    /* 增加内边距以提高高度 */
    border: 1px solid #ccc;
    border-radius: 5px;
    /* 添加圆角 */
    transition: border-color 0.3s;
}

input[type="text"]:focus,
input[type="password"]:focus {
    border-color: #5cb85c;
    outline: none;
}

.register-button {
    width: 100%;
    padding: 10px;
    background-color: #053f5c;
    /* 修改按钮颜色 */
    color: white;
    border: none;
    border-radius: 5px;
    /* 添加圆角 */
    cursor: pointer;
    transition: background-color 0.3s;
}

.register-button:hover {
    background-color: #042c3c;
    /* 悬停时的颜色 */
}

.links {
    margin-top: 10px;
    /* 缩小顶部间距 */
    text-align: center;
    /* 居中对齐 */
    display: flex;
    /* 使用flex布局 */
    justify-content: space-between;
    /* 使链接分散对齐 */
}

.link-item {
    color: black;
    /* 修改颜色为黑色 */
    text-decoration: none;
    font-size: 14px;
    /* 缩小字体 */
    margin: 0 15px;
    /* 设置左右间距为15px */
}

.links a:hover {
    text-decoration: underline;
}

.role-group {
  display: flex;
  justify-content: space-around;
  margin-bottom: 20px;
  font-size: 14px;
}

.role-group label {
  display: flex;
  align-items: center;
  gap: 5px;
}
</style>