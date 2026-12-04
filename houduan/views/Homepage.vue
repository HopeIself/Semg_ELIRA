<template>
  <div class="home-container">
    <div class="title-section">
      <h1>欢迎使用智能康复训练系统</h1>
      <p class="subtitle">请选择功能模块</p>
    </div>
    <!-- <button class="login-button" @click="goLogin">退出登录</button> -->

    <div class="card-group">
      <div class="card" @click="goTo('/personal')">
        <div class="card-text">个人情况</div>
      </div>
      <div class="card" @click="goTo('/wear')">
        <div class="card-text">开始训练</div>
      </div>
      <div class="card" @click="goTo('/history')">
        <div class="card-text">历史记录</div>
      </div>
      <!-- 在线指导模块按钮，点击跳转到到RTC页面 -->
      <div class="card" @click="goTo('/rtcpage')">
        <div class="card-text">在线指导模块</div>
      </div>
    </div>
  </div>
</template>

<script>
import { authHeaders, mountChat, secureApi } from './session.mjs';
import axios from 'axios';

export default {
  name: 'HomePage',
  methods: {
    goTo(path) {
      console.log(`导航到路径: ${path}`);
      this.$router.push({ path });
    },
    goLogin() {
      console.log('用户点击退出登录');
      this.$router.push({ path: "/" });
    },
    async initAISession(userId) {
      console.log('开始初始化AI会话');
      try {
        const res = await axios.post(secureApi("/api/init-ai-session"), { id: userId }, {headers:authHeaders()});
        console.log(`AI会话初始化成功，返回状态: ${res.status}`);
      } catch (err) {
        console.warn('AI 会话暂不可用');
      }
    },
  },
  mounted() {
    const userId=localStorage.getItem("id");
    if(userId)this.initAISession(userId);
    mountChat("7526864409868976143");
  }
};
</script>

<style scoped>
.home-container {
  width: 100vw;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  background: #f7f4e7;
  padding: 40px 20px;
  font-family: "Helvetica Neue", Arial, sans-serif;
}

.title-section {
  text-align: center;
  margin-bottom: 50px;
}

.title-section h1 {
  font-size: 32px;
  color: #333333;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 16px;
  color: #333333;
}

.card-group {
  display: flex;
  flex-direction: column;
  gap: 25px;
  width: 100%;
  max-width: 320px;
}

.card {
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
  padding: 20px;
  text-align: center;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  cursor: pointer;
}

.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
}

.card-text {
  font-size: 20px;
  font-weight: 600;
  color: #333333;
}

.login-button {
  font-size: 22px;
  font-weight: bold;
  position: fixed;
  top: 20px;
  right: 20px;
  background: transparent;
  border: none;
  color: #333333;
  cursor: pointer;
}

.login-button:hover {
  text-decoration: underline;
}
</style>
  