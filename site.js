
(()=>{"use strict";const $=id=>document.getElementById(id),kind=document.body.dataset.page,params=new URLSearchParams(location.search),entries=window.TRAVEL_ENTRIES.slice().sort((a,b)=>a.date.localeCompare(b.date)),fields=["year","country","city","tag","search"];const unique=a=>[...new Set(a)],esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),fmt=d=>d.slice(2).replaceAll("-","."),cities=[...new Map(entries.map(e=>[e.city,e])).values()],url=(p,k,v)=>p+"?"+new URLSearchParams({[k]:v}),cityurl=e=>url("city.html","city",e.city),entryurl=e=>url("diary.html","id",e.id);let filtered=entries.slice(),page=0;const specs=[{mime:"image/png",n:5},{mime:"image/jpeg",n:1},{mime:"image/png",n:3},{mime:"image/jpeg",n:1},{mime:"image/jpeg",n:1},{mime:"image/png",n:6,prefix:"approved-seattle-day1"},{mime:"application/pdf",n:19,prefix:"journal-dec10"}],cache=new Map();function asset(src){const m=/^__ASSET_(\d+)__$/.exec(src);if(!m)return Promise.resolve(src);const i=Number(m[1]);if(!cache.has(i)){const s=specs[i];cache.set(i,Promise.all(Array.from({length:s.n},(_,j)=>fetch("assets/"+(s.prefix||("template-"+i))+"-"+j+".b64").then(r=>{if(!r.ok)throw Error("Image unavailable");return r.text()}))).then(a=>"data:"+s.mime+";base64,"+a.join("").replace(/\s/g,"")).catch(e=>{cache.delete(i);throw e}))}return cache.get(i)}
function img(src,alt){return '<img loading="lazy" data-src="'+esc(src)+'" alt="'+esc(alt)+'">'}function loadImages(root=document){root.querySelectorAll("img[data-src]").forEach(el=>{const src=el.dataset.src;delete el.dataset.src;asset(src).then(v=>{el.src=v}).catch(()=>{el.alt+="（图片没加载出来）"})})}
function options(id,vals){if(!$(id))return;$(id).innerHTML='<option value="">全部</option>'+vals.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join("");if(params.has(id))$(id).value=params.get(id)}options("year",unique(entries.map(e=>e.date.slice(0,4))).map(x=>[x,x]));options("country",[...new Map(entries.map(e=>[e.country,e.countryZh+" · "+e.country])).entries()]);options("city",cities.map(e=>[e.city,e.cityZh+" · "+e.city]));options("tag",unique(entries.flatMap(e=>e.tags)).map(x=>[x,x]));if($("search"))$("search").value=params.get("search")||"";const selectedCity=kind==="city"?params.get("city"):null;if(selectedCity&&$("city")){$("city").value=selectedCity;$("city").disabled=true}const val=id=>$(id)?.value||"",empty=t=>'<div class="empty">'+esc(t||"没找到相关日记。")+'</div>';function apply(update=true){const q=val("search").trim().toLowerCase();filtered=entries.filter(e=>(kind!=="city"||e.city===selectedCity)&&(!val("year")||e.date.startsWith(val("year")))&&(!val("country")||e.country===val("country"))&&(!val("city")||e.city===val("city"))&&(!val("tag")||e.tags.includes(val("tag")))&&(!q||[e.date,e.city,e.cityZh,e.country,e.countryZh,e.title,e.description,e.trip,...e.tags].join(" ").toLowerCase().includes(q)));if(update&&$("year")){const p=new URLSearchParams();fields.forEach(k=>{if(val(k))p.set(k,val(k))});if(selectedCity)p.set("city",selectedCity);history.replaceState(null,"",location.pathname+(p.size?"?"+p:""))}page=filtered.length?1:0;render();const status=$("filterstatus");if(status){const n=fields.filter(k=>val(k)&&!$(k)?.disabled).length;status.textContent=n?"· "+n+" 项":""}}
function entryCoverPhoto(entry) {
  return entry.photos.find(photo => photo.src === entry.cardCover) || entry.photos.find(photo => photo.selected !== false);
}
function card(e){
  const photo = entryCoverPhoto(e);
  const brief = e.summary || e.description.slice(0, 28) + (e.description.length > 28 ? "…" : "");
  const description = ["home", "diaries", "city"].includes(kind) ? e.diarySummary || brief : e.description;
  if (kind === "diaries") {
    return '<article class="entry diary-entry"><a class="diary-cover-link" href="' + esc(entryurl(e)) + '">' +
      (photo ? img(photo.src, photo.title) : "") + '<h3>' + esc(e.title) + '</h3></a>' +
      '<time class="date" datetime="' + esc(e.date) + '">' + fmt(e.date) + '</time>' +
      '<p>' + esc(description) + '</p></article>';
  }
  return '<article class="entry">'+(photo ? img(photo.src, photo.title) : "")+'<span class="date">'+fmt(e.date)+' · DAY '+esc(e.day)+'</span><h3>'+esc(e.city)+' · '+esc(e.title)+'</h3><p>'+esc(description)+'</p><div class="entry-actions"><div class="tags">'+e.tags.map(t=>'<a class="tag" href="'+esc(url("diaries.html","tag",t))+'">'+esc(t)+'</a>').join("")+'</div><a class="btn" href="'+esc(entryurl(e))+'">阅读明信片 ↗</a></div></article>'}
function littleFramePlace(entry) {
  return entry.nationalPark?.replace(/ National Park$/, "") || entry.city;
}

function visiblePhotos(list) {
  return list.flatMap(entry => entry.photos
    .map((photo, index) => ({ photo, entry, key: entry.id + ":" + index }))
    .filter(({ photo }) => photo.selected !== false && (kind !== "gallery" || photo.inLittleFrames !== false)));
}

function photos(list) {
  const html = visiblePhotos(list).map(({ photo, entry, key }) => {
    const attrs = ' data-photo="' + esc(key) + '">';
    const image = img(photo.src, photo.title);
    if (kind !== "gallery") {
      return '<button class="photo"' + attrs + image +
        '<span>' + esc(photo.title + " · " + entry.city) + '</span></button>';
    }
    const theme = entry.nationalPark ? "alpine" : "city";
    const wide = photo.frameWide ? " photo-postcard--wide" : "";
    return '<button class="photo photo-postcard photo-postcard--' + theme + wide + '"' + attrs +
      '<span class="postcard-art">' + image + '<span class="postcard-lettering"><strong>' +
      esc(littleFramePlace(entry)) + '</strong></span></span></button>';
  }).join("");
  return html || empty("这里还没有照片。");
}

const stampCollections = [
    { title: "Cities", label: "城市", key: entry => entry.nationalPark ? null : entry.city, art: '<svg viewBox="0 0 90 65" aria-hidden="true"><path d="M10 57H80M36 57L43 20M54 57L47 20M32 20Q45 9 58 20L54 25H36Z M45 13V3M12 57V38H23V57M62 57V33H76V57" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"/></svg>', style: "city" },
    { title: "National Parks", label: "国家公园", key: entry => entry.nationalPark, art: '<span class="stamp-mountain" aria-hidden="true">⛰</span>', style: "park" },
    { title: "States", label: "州", key: entry => entry.state, art: "", style: "state" }
  ];

function stampsForCollection(entries, collection) {
  const visits = new Map();
  for (const entry of entries) {
    const name = collection.key(entry);
    if (name && !visits.has(name)) visits.set(name, entry);
  }
  return [...visits].map(([name, entry]) => ({ name, entry, art: collection.art, style: collection.style }));
}

function stampFace({ name, entry, art, style }) {
  const mark = style === "state" && entry.stateCode
    ? '<span class="stamp-state-code" aria-hidden="true">' + esc(entry.stateCode) + '</span>'
    : art;
  return mark + '<strong>' + esc(name) + '</strong><time datetime="' + esc(entry.date) + '">' +
    fmt(entry.date) + '</time>';
}

function renderStamps() {
  return stampCollections.map(collection => {
    const stamps = stampsForCollection(filtered, collection).map(stamp =>
      '<div class="stamp stamp--' + stamp.style + '">' + stampFace(stamp) + '</div>'
    ).join("");
    return '<section class="stamp-collection"><h3><span lang="en">' + collection.title + '</span> <small>' +
      collection.label + '</small></h3><div class="stamps">' + (stamps || empty("还没有邮戳。")) + '</div></section>';
  }).join("");
}

function journalBackCover() {
  const impressions = stampCollections.flatMap(collection => stampsForCollection(entries, collection))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date))
    .slice(0, 3);
  const names = impressions.map(stamp => stamp.name).join("、");
  const marks = impressions.map(stamp =>
    '<div class="journal-ink journal-ink--' + stamp.style + '">' + stampFace(stamp) + '</div>'
  ).join("");
  return '<div class="journal-back-cover" role="img" aria-label="Voyage Notes 复古拼贴封底' +
    (names ? '，邮戳：' + esc(names) : '') + '">' + marks + '</div>';
}

function render(){if($("resultcount"))$("resultcount").textContent=filtered.length+" / "+entries.length+" 封明信片";if($("cards"))$("cards").innerHTML=(kind==="home"?entries.slice(-3).reverse():filtered).map(card).join("")||empty();if($("photos"))$("photos").innerHTML=photos(filtered);if($("events"))$("events").innerHTML=filtered.map(e=>'<article class="event timeline-inline" style="display:block"><small>'+fmt(e.date)+' · '+esc(e.trip)+'</small><div class="timeline-title-row" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:nowrap"><h3 style="flex:1;min-width:0;margin:5px 0;line-height:1.4;overflow-wrap:anywhere">'+esc(e.cityZh)+' · Day '+esc(e.day)+' · '+esc(e.title)+'</h3><a class="btn secondary timeline-read" style="flex:0 0 auto;white-space:nowrap;min-height:32px;padding:5px 8px;font-size:12px" href="'+esc(entryurl(e))+'">阅读 →</a></div></article>').join("")||empty();if($("stampgrid"))$("stampgrid").innerHTML=renderStamps();if($("bookstage"))renderBook(false);loadImages()}
let viewerRequest = 0;
function show(src, title, label = title) {
  const request = ++viewerRequest;
  const dialog = $("viewer"), image = $("large"), download = $("download");
  $("viewtitle").textContent = label;
  image.removeAttribute("src");
  image.alt = title;
  download?.removeAttribute("href");
  if (!dialog.open) dialog.showModal();
  asset(src).then(value => {
    if (request !== viewerRequest) return;
    image.src = value;
    if (download) {
      download.href = value;
      download.download = title + (value.startsWith("data:image/png") || /\.png$/i.test(value) ? ".png" : ".jpg");
    }
  }).catch(() => {
    if (request === viewerRequest) image.alt = "图片没加载出来";
  });
}

const galleryViewer = $("photonavigation");
let galleryPhotos = [], galleryIndex = 0;
function showGalleryPhoto(index) {
  galleryIndex = (index + galleryPhotos.length) % galleryPhotos.length;
  const { photo, entry } = galleryPhotos[galleryIndex];
  $("photoposition").textContent = (galleryIndex + 1) + " / " + galleryPhotos.length;
  $("photoprev").hidden = $("photonext").hidden = galleryPhotos.length < 2;
  const place = littleFramePlace(entry);
  const preview = $("postcard-preview");
  if (preview) {
    preview.classList.toggle("photo-postcard--alpine", Boolean(entry.nationalPark));
    preview.classList.toggle("photo-postcard--wide", Boolean(photo.frameWide));
    $("postcard-preview-place").textContent = place;
  }
  show(photo.src, photo.title, place);
}
if (galleryViewer) {
  $("photoprev").onclick = () => showGalleryPhoto(galleryIndex - 1);
  $("photonext").onclick = () => showGalleryPhoto(galleryIndex + 1);
  $("viewer").addEventListener("keydown", event => {
    if (galleryPhotos.length < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showGalleryPhoto(galleryIndex + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
}
function journalName(e){return e.city+" Day "+Number(e.day)}
let stripKey="",stripFrame=0,drag=null,suppressClick=false,ignoreScrollUntil=0;
function selectJournal(n, animate = false, center = true) {
  const stage = $("bookstage");
  const first = stage.dataset.cover ? 0 : 1;
  const last = filtered.length + (stage.hasAttribute("data-back-cover") && filtered.length ? 1 : 0);
  if (n < first || n > last || n === page) return;
  const direction = animate ? (n > page ? "forward" : "back") : null;
  page = n;
  renderBook(direction, center);
}
function renderStrip(center=true){const strip=$("journalstrip");if(!strip)return;const key=filtered.map(e=>e.id).join("|");if(key!==stripKey||!strip.children.length){stripKey=key;strip.innerHTML=filtered.map((e,i)=>'<button type="button" class="journal-thumb" data-page="'+(i+1)+'" aria-label="'+esc(journalName(e))+'">'+img(e.page,journalName(e))+'<span>'+esc(journalName(e))+'</span></button>').join("");loadImages(strip)}strip.hidden=!filtered.length||page===0||page>filtered.length;strip.querySelectorAll(".journal-thumb").forEach((b,i)=>{b.classList.toggle("active",i+1===page);b.setAttribute("aria-pressed",String(i+1===page))});if(center){const b=strip.children[page-1];if(b){ignoreScrollUntil=performance.now()+120;strip.scrollLeft=b.offsetLeft+b.offsetWidth/2-strip.clientWidth/2}}}
function renderBook(direction, center = true) {
  const stage = $("bookstage");
  const previous = direction && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? stage.querySelector("#bookimage img, .journal-back-cover")
    : null;
  const bounds = previous && (!previous.matches("img") || previous.naturalWidth) ? previous.getBoundingClientRect() : null;
  const entry = filtered[page - 1];
  const cover = page === 0 && filtered.length ? stage.dataset.cover : "";
  const hasBack = stage.hasAttribute("data-back-cover") && filtered.length > 0;
  const back = hasBack && page === filtered.length + 1;
  const pageImage = entry ? img(entry.page, journalName(entry)) : "";
  const zoomable = entry && $("viewer");
  const pageContent = zoomable
    ? '<button type="button" class="journal-page-zoom" id="journal-page-zoom" aria-label="放大 ' +
      esc(journalName(entry)) + '">' + pageImage + '</button>'
    : pageImage;
  stage.style.removeProperty("min-height");
  stage.innerHTML = cover
    ? '<div class="paper"><div id="bookimage"><img class="journal-cover-image" src="' + esc(cover) +
      '" alt="Voyage Notes 旅行手账封面" width="1086" height="1448"></div></div>'
    : back ? '<div class="paper"><div id="bookimage">' + journalBackCover() + '</div></div>'
    : entry ? '<div class="paper"><div id="bookimage">' + pageContent + '</div></div>' : empty();
  if (zoomable) $("journal-page-zoom").onclick = () => show(entry.page, journalName(entry));
  if ((entry || cover || back) && bounds?.height) {
    const sheet = document.createElement("div");
    sheet.className = "journal-turn-sheet journal-turn-sheet--" + direction;
    sheet.setAttribute("aria-hidden", "true");
    sheet.style.width = bounds.width + "px";
    sheet.style.height = bounds.height + "px";
    const leaf = previous.cloneNode(true);
    if (leaf.matches("img")) {
      leaf.loading = "eager";
      leaf.alt = "";
    }
    sheet.append(leaf);
    stage.style.minHeight = bounds.height + "px";
    stage.append(sheet);
    const finish = event => {
      if (event.target !== sheet || sheet.parentNode !== stage) return;
      sheet.remove();
      stage.style.removeProperty("min-height");
    };
    sheet.addEventListener("animationend", finish);
    sheet.addEventListener("animationcancel", finish);
  }
  $("pagecount").textContent = cover || back ? "" : entry ? journalName(entry) + " · " + page + " / " + filtered.length : "0 篇";
  $("prev").hidden = Boolean(cover);
  $("prev").disabled = (!entry && !back) || (!stage.dataset.cover && page <= 1);
  $("prev").textContent = back ? "← 回到末页" : page === 1 && stage.dataset.cover ? "← 回封面" : "← 上一页";
  $("next").textContent = cover ? "打开手账 →" : hasBack && page === filtered.length ? "合上手账 →" : "下一页 →";
  $("next").hidden = back;
  $("next").disabled = !filtered.length || page >= filtered.length + Number(hasBack);
  loadImages(stage);
  renderStrip(center);
}

if($("stats"))$("stats").innerHTML=[[unique(entries.map(e=>e.country)).length,"个国家"],[cities.length,"座城市"],[entries.length,"封明信片"]].map(([n,t])=>'<div class="stat"><strong>'+String(n).padStart(2,"0")+'</strong><span>'+t+'</span></div>').join("");
if($("heroimg")&&entries.length){
const hero = $("herocarousel");
const photoEntries = entries.filter(entry => entryCoverPhoto(entry));
const approved = photoEntries.filter(entry => entry.approved !== false && entry.page);
const pool = approved.length ? approved : photoEntries;
if (!pool.length) {
  (hero || $("heroimg")).hidden = true;
} else if (!hero) {
  $("heroimg").dataset.src = entryCoverPhoto(pool[0]).src;
} else {
let current=0,serial=0,timer=null,hover=false,focused=false,start=null,suppress=false;
const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
const image=$("heroimg"),link=$("herolink"),caption=$("herocaption"),stamp=$("herostamp"),controls=$("herocontrols");
function schedule(){clearInterval(timer);timer=null;if(pool.length>1&&!reducedMotion.matches&&!hover&&!focused&&!document.hidden)timer=setInterval(()=>change(current+1),3000)}
function change(n){current=(n+pool.length)%pool.length;const e=pool[current],token=++serial;const photo=entryCoverPhoto(e);image.style.opacity=image.hasAttribute("src")?".25":"1";asset(photo.src).then(v=>{if(token!==serial)return;image.src=v;image.alt=photo?.title?e.city+" · "+photo.title:e.city+" Day "+Number(e.day);image.style.opacity="1"}).catch(()=>{if(token!==serial)return;image.removeAttribute("src");image.alt="明信片没加载出来";image.style.opacity="1"});caption.textContent=e.city+" · Day "+Number(e.day)+" — "+e.trip;stamp.replaceChildren(...["AIR MAIL",fmt(e.date),e.city.toUpperCase()+" ♡"].flatMap((t,i)=>i?[document.createElement("br"),document.createTextNode(t)]:[document.createTextNode(t)]));link.href=entryurl(e);link.setAttribute("aria-label","阅读 "+e.city+" Day "+Number(e.day)+" 明信片");$("herocount").textContent=(current+1)+" / "+pool.length}
function manual(delta){change(current+delta);schedule()}
controls.hidden=pool.length<=1;change(0);if(pool.length>1){$("heroprev").onclick=()=>manual(-1);$("heronext").onclick=()=>manual(1);hero.addEventListener("mouseenter",()=>{hover=true;schedule()});hero.addEventListener("mouseleave",()=>{hover=false;schedule()});hero.addEventListener("focusin",()=>{focused=true;schedule()});hero.addEventListener("focusout",e=>{if(!hero.contains(e.relatedTarget)){focused=false;schedule()}});hero.addEventListener("touchstart",e=>{suppress=false;start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});hero.addEventListener("touchend",e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){suppress=true;manual(dx<0?1:-1)}},{passive:true});hero.addEventListener("touchcancel",()=>start=null,{passive:true});link.addEventListener("click",e=>{if(suppress){e.preventDefault();suppress=false}});document.addEventListener("visibilitychange",schedule);reducedMotion.addEventListener("change",schedule);schedule()}
}}

if ($("pins") && $("map-preview")) {
  const ns = "http://www.w3.org/2000/svg";
  const viewport = $("mapviewport");
  const pins = new Map();
  const cityButtons = new Map();
  let selected;

  function selectMapCity(entry) {
    if (selected === entry.city) return;
    pins.get(selected)?.removeAttribute("aria-current");
    cityButtons.get(selected)?.setAttribute("aria-pressed", "false");
    selected = entry.city;
    pins.get(selected).setAttribute("aria-current", "true");
    cityButtons.get(selected)?.setAttribute("aria-pressed", "true");
    $("map-location").textContent = entry.city + " · " + entry.cityZh;
    const preview = $("map-preview");
    preview.innerHTML = entries.filter(item => item.city === selected).reverse().map(item =>
      '<a class="map-postcard" href="' + esc(entryurl(item)) + '">' +
      img(item.page, "") +
      '<span class="map-postcard-copy"><strong>' + esc(item.title) + '</strong>' +
      '<time datetime="' + esc(item.date) + '">' + fmt(item.date) + '</time></span></a>'
    ).join("");
    loadImages(preview);
  }

  for (const entry of cities) {
    const x = (entry.lon + 180) * 2, y = (85 - entry.lat) * 2;
    const pin = document.createElementNS(ns, "a");
    pin.setAttribute("href", cityurl(entry));
    pin.setAttribute("class", "pin");
    pin.setAttribute("aria-label", "查看" + entry.cityZh + "的明信片");
    const hit = document.createElementNS(ns, "circle");
    const mark = document.createElementNS(ns, "circle");
    const label = document.createElementNS(ns, "text");
    for (const circle of [hit, mark]) {
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
    }
    hit.setAttribute("class", "hit");
    hit.setAttribute("r", 22);
    mark.setAttribute("class", "pin-mark");
    mark.setAttribute("r", 4);
    label.setAttribute("x", x + 11);
    label.setAttribute("y", y - 8);
    label.textContent = entry.city;
    pin.append(hit, mark, label);
    pin.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") selectMapCity(entry);
    });
    pin.addEventListener("focus", () => selectMapCity(entry));
    pin.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectMapCity(entry);
    });
    $("pins").append(pin);
    pins.set(entry.city, pin);

    if (cities.length > 1) {
      const choice = document.createElement("button");
      choice.type = "button";
      choice.textContent = entry.cityZh;
      choice.setAttribute("aria-pressed", "false");
      choice.onclick = () => selectMapCity(entry);
      $("mapcities").append(choice);
      cityButtons.set(entry.city, choice);
    }
  }

  $("mapzoom").onclick = () => {
    const zoomed = viewport.classList.toggle("zoomed");
    $("mapzoom").setAttribute("aria-pressed", String(zoomed));
    $("mapzoom").textContent = zoomed ? "缩小地图 −" : "放大地图 ＋";
    const activePin = pins.get(selected) || pins.values().next().value;
    const mark = activePin?.querySelector(".pin-mark");
    if (mark) {
      const target = mark.getBoundingClientRect();
      const bounds = viewport.getBoundingClientRect();
      viewport.scrollLeft += target.left - bounds.left - bounds.width / 2;
    }
  };
}
if($("cityhead")){const e=cities.find(x=>x.city===selectedCity);$("cityhead").innerHTML=e?'<div class="eyebrow">'+esc(e.country)+'</div><h1>'+esc(e.city)+'</h1><p>'+esc(e.cityZh)+' · '+entries.filter(x=>x.city===e.city).length+' 封明信片</p><a href="explore.html">← 返回世界地图</a>':empty("找不到这座城市。");if(e)$("crumb-current").textContent=e.city}
if ($("detail")) {
  const entry = entries.find(item => item.id === params.get("id"));
  if (!entry) {
    $("detail").innerHTML = empty("找不到这封明信片。");
  } else {
    const name = journalName(entry);
    document.title = name + " · Postcards from Linna";
    const crumb = $("crumb-current")?.closest(".crumb");
    if (crumb) crumb.innerHTML = '<a href="' + esc(cityurl(entry)) + '">← 返回 ' + esc(entry.city) + '</a>';
    const back = entry.backNote
      ? '<div id="postcard-back" class="postcard-back" hidden><blockquote>' + esc(entry.backNote) +
        '</blockquote><span class="postcard-back-date">' + esc(entry.city) + ' · ' + fmt(entry.date) +
        '</span></div><button type="button" id="postcard-turn" class="postcard-turn" aria-expanded="false" aria-controls="postcard-back">翻到背面 ↻</button>'
      : "";
    $("detail").innerHTML = '<div class="detailimage"><div id="postcard-front">' +
      '<button type="button" id="detailzoom" aria-label="高清阅读 ' + esc(name) + '">' + img(entry.page, name) +
      '</button></div>' + back + '</div>';
    $("detailzoom").onclick = () => show(entry.page, name);
    const turn = $("postcard-turn");
    if (turn) turn.onclick = () => {
      const showBack = $("postcard-back").hidden;
      $("postcard-front").hidden = showBack;
      $("postcard-back").hidden = !showBack;
      turn.setAttribute("aria-expanded", String(showBack));
      turn.textContent = showBack ? "翻回正面 ↻" : "翻到背面 ↻";
    };
  }
}
if($("crumb-current")&&!$("crumb-current").textContent)$("crumb-current").textContent=({map:"Explore",diaries:"Diaries",journal:"Journal",gallery:"Little Frames",timeline:"Timeline",stamps:"Stamps"})[kind]||"Archive";
fields.forEach(k=>$(k)?.addEventListener(k==="search"?"input":"change",()=>apply()));if($("reset"))$("reset").onclick=()=>{fields.forEach(k=>{if($(k)&&!$(k).disabled)$(k).value=""});apply()};if($("bookstage")){$("prev").onclick=()=>selectJournal(page-1,true);$("next").onclick=()=>selectJournal(page+1,true);let start=null;$("bookstage").addEventListener("touchstart",e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});$("bookstage").addEventListener("touchend",e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];start=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5){selectJournal(page+(dx<0?1:-1),true)}},{passive:true});$("bookstage").addEventListener("touchcancel",()=>start=null,{passive:true})}
if($("journalstrip")){const strip=$("journalstrip");strip.addEventListener("click",ev=>{if(suppressClick){ev.preventDefault();suppressClick=false;return}const b=ev.target.closest("[data-page]");if(b)selectJournal(Number(b.dataset.page),true)});strip.addEventListener("scroll",()=>{if(stripFrame)return;stripFrame=requestAnimationFrame(()=>{stripFrame=0;if(performance.now()<ignoreScrollUntil&&!drag)return;const mid=strip.scrollLeft+strip.clientWidth/2;let best=null,dist=Infinity;for(const b of strip.children){const d=Math.abs(b.offsetLeft+b.offsetWidth/2-mid);if(d<dist){best=b;dist=d}}if(best)selectJournal(Number(best.dataset.page),false,false)})},{passive:true});strip.addEventListener("pointerdown",ev=>{suppressClick=false;ignoreScrollUntil=0;if(ev.pointerType==="mouse"&&ev.button===0)drag={id:ev.pointerId,x:ev.clientX,left:strip.scrollLeft,moved:false}});strip.addEventListener("pointermove",ev=>{if(!drag||ev.pointerId!==drag.id)return;const dx=ev.clientX-drag.x;if(!drag.moved&&Math.abs(dx)>5){drag.moved=true;strip.setPointerCapture(ev.pointerId);strip.classList.add("dragging")}if(drag.moved){ev.preventDefault();strip.scrollLeft=drag.left-dx}});const finish=ev=>{if(drag&&ev.pointerId===drag.id){suppressClick=drag.moved;drag=null;strip.classList.remove("dragging");if(strip.hasPointerCapture(ev.pointerId))strip.releasePointerCapture(ev.pointerId)}};strip.addEventListener("pointerup",finish);strip.addEventListener("pointercancel",finish);strip.addEventListener("pointerleave",ev=>{if(drag&&!drag.moved)finish(ev)});strip.addEventListener("dragstart",ev=>ev.preventDefault());document.addEventListener("keydown",ev=>{if($("viewer")?.open||ev.altKey||ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.target.closest("input,select,textarea,dialog"))return;if(ev.key==="ArrowLeft"||ev.key==="ArrowRight"){ev.preventDefault();selectJournal(page+(ev.key==="ArrowRight"?1:-1),true)}})}
$("mobilemenu").onclick=()=>{const open=$("navlinks").classList.toggle("is-open");$("mobilemenu").setAttribute("aria-expanded",String(open));$("mobilemenu").setAttribute("aria-label",open?"收起导航":"展开导航")};if($("close"))$("close").onclick=()=>$("viewer").close();document.addEventListener("click",ev=>{const b=ev.target.closest("[data-photo]");if(!b)return;
  if(galleryViewer){
    galleryPhotos=visiblePhotos(filtered);
    const index=galleryPhotos.findIndex(({key})=>key===b.dataset.photo);
    if(index>=0)showGalleryPhoto(index);
    return;
  }
  const [id,i]=b.dataset.photo.split(":");
  const entry=entries.find(e=>e.id===id),p=entry?.photos[Number(i)];
  if(p)show(p.src,p.title,kind==="gallery"?littleFramePlace(entry):p.title);
});apply(false);if($("bookstage")){const i=filtered.findIndex(e=>e.id===params.get("id"));page=i>=0?i+1:$("bookstage").dataset.cover?0:filtered.length?1:0;renderBook(false)}loadImages();
})();
