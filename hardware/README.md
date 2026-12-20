# ESP32 采集示例

在 Arduino 环境安装 WiFiManager、Adafruit GFX 和 SSD1306 库。通过编译参数 `EMG_SERVER_HOST` 设置受信局域网接收端的字符串地址。默认回环地址不会将样本发送到外部主机。接收端的 UDP 端口为 6000。使用 WiFiManager 在本机配网，勿把网络口令写入源码。仅在隔离网络传输模拟数据。
