# ELIRA · 表面肌电训练研究原型

[English](README_en.md) · [服务配置](CREDENTIALS.md) · [MIT 代码许可](LICENSE)

项目包含 Vue 前端、Flask 后端、肌电信号处理脚本和 ESP32 采集示例。公开版用简图展示动作，默认不连接任何指定的远程业务服务器。仅供本机研究和模拟数据演示，不提供医疗建议。请勿将原型直接开放到公网或使用真实患者资料。

## 本机试用

1. 在仓库根目录创建并激活 Python 虚拟环境，运行 `python -m pip install -r software/requirements.txt`。PyTorch 可使用适合本机的 CPU 版本。
2. 进入 `houduan`，运行 `python create_reference.py` 创建无数据的参考工作簿。重复运行会拒绝覆盖。需要评估功能时，自行填入与演示档案的性别、年龄相符的合成特征值。没有匹配行时不会提供推测值。
3. 在同一目录运行 `python app.py`。默认监听本机 5000 端口。账户与医生表仅在本机创建。
4. 在另一终端进入 `software/qianduan/vue01`，执行 `npm ci` 和 `npm run serve`。打开终端显示的本机地址。使用 `npm run build` 可生成静态文件。
5. 可选模型、语音与聊天功能请按配置文档启用。请使用虚构档案。选择外部服务时，相关输入会发送给所配置的提供商。

## 运行约定

- 前端默认同源访问。开发代理用 `ELIRA_BACKEND` 指向本机服务。静态部署时将 `/api`、`/user` 及 `/generate` 转发到自己的后端。将聊天机器人的公开 ID 放在前端本地配置 `VUE_APP_COZE_BOT_ID` 中，未设置时不挂载组件。不要将密钥放在前端配置中。
- PDF 报告需通过 `ELIRA_FONT` 和可选的 `ELIRA_FONT_BOLD` 指定有权使用的本机中文 TrueType 字体。标准图表按输入在本机生成。
- 采集端见 [硬件说明](hardware/README.md)。训练所需的私有数据和权重不随代码提供。若使用独立 S-EMG 脚本，先运行其训练步骤。
- 后端回归测试在仓库根目录执行 `python -m unittest discover -s tests`。前端会话测试在 Vue 目录执行 `node --test tests/session.test.mjs`。

项目文档采用 [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/)。
