const defaultOrigin = "/";
const scriptUrl = "https://lf-cdn.coze.cn/obj/unpkg/flow-platform/chat-app-sdk/1.2.0-beta.10/libs/cn/index.js";
const configMessage = "请使用 HTTPS 打开系统，并为 VUE_APP_API_BASE 配置可访问的 HTTPS 后端。本机开发可使用 localhost。";
const loopback = host => host === "localhost" || host === "[::1]" || /^127(?:\.\d{1,3}){3}$/.test(host);
const trusted = u => u.protocol === "https:" || (u.protocol === "http:" && loopback(u.hostname));
let sdkLoading, active, sequence = 0;

export function secureApi(path, fallback = defaultOrigin) {
  try {
    const pageUrl = new URL(window.location.href);
    const override = process.env.VUE_APP_API_BASE;
    const base = new URL(override || fallback, pageUrl);
    if (!override && base.protocol === "http:" && !loopback(base.hostname)) base.protocol = "https:";
    if (!trusted(pageUrl) || !trusted(base) || (base.protocol === "http:" && !loopback(pageUrl.hostname)) || base.username || base.password ||
        !path.startsWith("/") || path.startsWith("//")) throw Error();
    const url = new URL(base.pathname.replace(/\/$/, "") + path, base.origin);
    if (url.origin !== base.origin) throw Error();
    return url.href;
  } catch { throw Error(configMessage); }
}

export function authHeaders() {
  const token = sessionStorage.getItem("session-jwt");
  if (!token) throw Error("登录已失效，请重新登录。");
  return {Authorization: "Bearer " + token};
}

export function saveLogin(token) {
  if (typeof token !== "string" || !token.trim()) throw Error("登录服务未返回会话令牌，请检查后端版本。");
  sessionStorage.setItem("session-jwt", token);
  localStorage.removeItem("token");
}

export function clearLogin() {
  sequence++;
  if (active?.client) active.client.destroy();
  active = undefined;
  sessionStorage.removeItem("session-jwt");
  localStorage.removeItem("token");
  localStorage.removeItem("id");
  localStorage.removeItem("role");
  document.getElementById("coze-chat-status")?.remove();
}

function loadSdk() {
  if (window.CozeWebSDK) return Promise.resolve(window.CozeWebSDK);
  if (!sdkLoading) {
    sdkLoading = new Promise((resolve,reject) => {
      const script = document.createElement("script");
      script.src = scriptUrl;
      script.onload = () => window.CozeWebSDK ? resolve(window.CozeWebSDK) :
        reject(Error("聊天组件加载失败，请刷新重试。"));
      script.onerror = () => { script.remove(); reject(Error("聊天组件加载失败，请刷新重试。")); };
      document.head.appendChild(script);
    }).catch(error => { sdkLoading=undefined;throw error; });
  }
  return sdkLoading;
}

function displayUnavailable(message) {
  let status=document.getElementById("coze-chat-status");
  if (!status) {
    status=document.createElement("p");status.id="coze-chat-status";
    status.setAttribute("role","status");document.body.appendChild(status);
  }
  status.textContent=message;
}

async function temporaryToken(login) {
  if (authHeaders().Authorization !== login) throw Error("登录身份已更改，请重新打开聊天。");
  const response = await fetch(secureApi("/api/get_access_token"), {
    method:"POST", headers:{Authorization:login}, cache:"no-store", redirect:"error",
  });
  if (!response.ok) {
    if (response.status===401 || response.status===403) throw Error("聊天登录已失效，请重新登录。");
    throw Error("聊天服务暂不可用，请检查后端的扣子 OAuth 配置。");
  }
  const {access_token} = await response.json();
  if (typeof access_token!=="string" || !access_token) throw Error("聊天服务没有返回可用令牌。");
  if (authHeaders().Authorization !== login) throw Error("登录身份已更改，请重新打开聊天。");
  return access_token;
}

export async function mountChat(botId = process.env.VUE_APP_COZE_BOT_ID) {
  if (!botId) return;
  const generation=sequence;
  try {
    const login=authHeaders().Authorization;
    if (active?.login===login && active.botId===botId) return await active.ready;
    if (active?.client) active.client.destroy();
    const state={login,botId};active=state;
    state.ready=(async()=>{
      const token=await temporaryToken(login);
      const sdk=await loadSdk();
      if(active!==state || generation!==sequence)return;
      state.client=new sdk.WebChatClient({config:{bot_id:botId},componentProps:{title:"Coze"},
        auth:{type:"token",token,onRefreshToken:()=>temporaryToken(login).catch(error=>{
          if(active===state)displayUnavailable("聊天续期失败，请检查登录状态后重试。");
          throw error;
        })}});
      document.getElementById("coze-chat-status")?.remove();
    })().catch(error=>{if(active===state)active=undefined;throw error;});
    return await state.ready;
  } catch(error) {
    if(generation===sequence) displayUnavailable(error instanceof TypeError ? "聊天服务连接失败。请检查 HTTPS 后端地址后刷新。" : error.message);
  }
}
