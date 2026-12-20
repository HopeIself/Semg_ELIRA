const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  productionSourceMap: false,
  devServer: {
    host: '127.0.0.1',
    proxy: {
      '^/(api|user)(/|$)|^/generate$': {
        target: process.env.ELIRA_BACKEND || 'http://127.0.0.1:5000',
        changeOrigin: true
      }
    }
  }
})
