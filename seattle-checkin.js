const bucket = "seattle-checkins";
const byId = id => document.getElementById(id);
const section = byId("seattle-checkin");

function dateLabel(date) {
  return date.slice(2).replaceAll("-", ".");
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image encoding failed")), type, quality);
  });
}

async function preparePhoto(file) {
  if (!file || file.size > 15 * 1024 * 1024) throw new Error("请选择一张小于 15 MB 的照片。");
  let image;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new Error("这张照片打不开，试试 JPG、PNG 或 WebP。");
  }
  try {
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await canvasBlob(canvas, "image/jpeg", 0.84);
  } finally {
    image.close();
  }
}

async function makeStamp(date) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 620;
  const ink = canvas.getContext("2d");
  ink.fillStyle = "#f5efe2";
  ink.fillRect(0, 0, 960, 620);
  ink.strokeStyle = ink.fillStyle = "#3e5a4b";
  ink.lineWidth = 4;
  ink.strokeRect(46, 46, 868, 528);
  ink.strokeRect(57, 57, 846, 506);
  ink.save();
  ink.translate(327, 80);
  ink.scale(3.4, 3.4);
  ink.lineWidth = 1.8;
  ink.lineCap = "round";
  ink.lineJoin = "round";
  ink.stroke(new Path2D("M10 57H80M36 57L43 20M54 57L47 20M32 20Q45 9 58 20L54 25H36Z M45 13V3M12 57V38H23V57M62 57V33H76V57"));
  ink.restore();
  ink.textAlign = "center";
  ink.font = "italic 104px Georgia, serif";
  ink.fillText("Seattle", 480, 370);
  ink.font = "34px Georgia, serif";
  ink.fillText(dateLabel(date), 480, 436);
  ink.font = '30px "PingFang SC", "Noto Sans CJK SC", sans-serif';
  ink.fillText("我也到过这里", 480, 506);
  return canvasBlob(canvas, "image/png");
}

async function loadGallery(client) {
  const { data, error } = await client.rpc("approved_seattle_checkins");
  if (error) throw error;
  if (!data?.length) return;
  const paths = data.map(item => item.photo_path);
  const signed = await client.storage.from(bucket).createSignedUrls(paths, 300);
  if (signed.error) throw signed.error;
  const urls = new Map(signed.data.filter(item => item.signedUrl && !item.error).map(item => [item.path, item.signedUrl]));
  const gallery = byId("seattle-guest-photos");
  for (const item of data) {
    const url = urls.get(item.photo_path);
    if (!url) continue;
    const figure = document.createElement("figure");
    const photo = document.createElement("img");
    const caption = document.createElement("figcaption");
    photo.src = url;
    photo.loading = "lazy";
    photo.alt = "访客分享的西雅图照片";
    caption.textContent = dateLabel(item.submitted_on);
    figure.append(photo, caption);
    gallery.append(figure);
  }
  byId("seattle-guest-album").hidden = !gallery.childElementCount;
}

function loadTurnstile(siteKey) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = () => {
      try {
        window.turnstile.ready(() => resolve(window.turnstile.render("#seattle-challenge", { sitekey: siteKey })));
      } catch (error) {
        reject(error);
      }
    };
    script.onerror = reject;
    document.head.append(script);
  });
}

async function initializeCheckin() {
  const status = byId("seattle-checkin-status");
  const form = byId("seattle-checkin-form");
  const input = byId("seattle-photo");
  const consent = byId("seattle-consent");
  const submit = byId("seattle-submit");
  const thumb = byId("seattle-photo-preview");
  const response = await fetch(new URL("./seattle-checkin-config.json", import.meta.url), { cache: "no-store" });
  if (!response.ok) throw new Error("Check-in configuration unavailable");
  const config = await response.json();
  if (!config.url || !config.publishableKey) return;
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url) ||
      !config.publishableKey.startsWith("sb_publishable_")) {
    throw new Error("Expected the Supabase project URL and a publishable key");
  }
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.1/+esm");
  const client = createClient(config.url, config.publishableKey, { auth: { storageKey: "linna-seattle-visitor" } });
  let session = (await client.auth.getSession()).data.session;
  let widget;
  let uploadPhoto;
  let previewUrl;
  let stampUrl;
  let preparation = 0;
  let busy = false;
  loadGallery(client).catch(() => {
    byId("seattle-gallery-status").hidden = false;
  });

  async function displayStamp(receipt) {
    const blob = await makeStamp(receipt);
    if (stampUrl) URL.revokeObjectURL(stampUrl);
    stampUrl = URL.createObjectURL(blob);
    byId("seattle-stamp-preview").src = stampUrl;
    const download = byId("seattle-stamp-download");
    download.href = stampUrl;
    download.download = "Seattle-" + receipt + ".png";
    byId("seattle-stamp-card").hidden = false;
    form.hidden = true;
    status.textContent = "你已打卡。照片通过审核后才会出现在这里。";
  }

  if (session) {
    const receipt = await client.rpc("seattle_checkin_receipt");
    if (receipt.error) throw receipt.error;
    if (receipt.data) {
      await displayStamp(receipt.data);
      return;
    }
  }
  if (!session && config.turnstileSiteKey) widget = await loadTurnstile(config.turnstileSiteKey);
  status.textContent = "传一张你在西雅图拍的照片，带走一枚邮戳。";
  form.hidden = false;
  input.disabled = false;
  consent.disabled = false;

  input.addEventListener("change", async () => {
    const selection = ++preparation;
    uploadPhoto = null;
    submit.disabled = true;
    thumb.hidden = true;
    thumb.removeAttribute("src");
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (!input.files[0]) return;
    try {
      const photo = await preparePhoto(input.files[0]);
      if (selection !== preparation) return;
      uploadPhoto = photo;
      previewUrl = URL.createObjectURL(photo);
      thumb.src = previewUrl;
      thumb.hidden = false;
      status.textContent = "照片准备好了。";
    } catch (error) {
      if (selection === preparation) status.textContent = error.message;
    } finally {
      if (selection === preparation) submit.disabled = !uploadPhoto;
    }
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!uploadPhoto || !consent.checked || busy) return;
    const captchaToken = widget === undefined ? undefined : window.turnstile.getResponse(widget);
    if (!session && widget !== undefined && !captchaToken) {
      status.textContent = "请先完成验证，再上传照片。";
      return;
    }
    busy = true;
    input.disabled = consent.disabled = submit.disabled = true;
    status.textContent = "正在上传照片…";
    try {
      if (!session) {
        const signIn = await client.auth.signInAnonymously({ options: { captchaToken } });
        if (signIn.error) throw signIn.error;
        session = signIn.data.session;
        if (widget !== undefined) {
          window.turnstile.remove(widget);
          widget = undefined;
        }
      }
      await client.storage.from(bucket).upload(session.user.id + "/seattle.jpg", uploadPhoto, { contentType: "image/jpeg", upsert: false });
      // The server also finalizes an upload that arrived during a previous network retry.
      const receipt = await client.rpc("submit_seattle_checkin");
      if (receipt.error || !receipt.data) throw receipt.error || new Error("No check-in receipt");
      await displayStamp(receipt.data);
    } catch {
      status.textContent = "这次没传好，可以再试一次。";
      if (!session && widget !== undefined) window.turnstile.reset(widget);
    } finally {
      busy = false;
      input.disabled = consent.disabled = false;
      submit.disabled = !uploadPhoto;
    }
  });
}

if (new URLSearchParams(location.search).get("city") === "Seattle") {
  section.hidden = false;
  initializeCheckin().catch(() => {
    byId("seattle-checkin-status").textContent = "打卡暂时打不开，稍后再试。";
  });
}
