# ELIRA

[中文](README.md) · [Configuration](CREDENTIALS.md)

A local research prototype combining Vue, Flask and ESP32 surface EMG acquisition. Use synthetic inputs only. Do not expose this prototype directly to the internet or use it for clinical decisions.

Install `software/requirements.txt` in a Python virtual environment. In `houduan` run `python create_reference.py` once to create an empty local feature table, then `python app.py`. Supply your own synthetic reference rows for assessment. Run `npm ci` and `npm run serve` in `software/qianduan/vue01`. The dev proxy uses loopback by default.

External model services need server-side credentials. Chat stays off until a public `VUE_APP_COZE_BOT_ID` is configured. Set `ELIRA_FONT` to a local CJK TrueType font for PDF export. Train models locally. Never commit data, trained weights, network configuration or credentials.

[MIT code license](LICENSE) · [CC BY-ND 4.0 documentation](https://creativecommons.org/licenses/by-nd/4.0/).
