/* ============================================================
   线上细调补丁（加载于 data.js 之后、app 逻辑之前）
   1) 主题标签用完整学科名，避免与同名大词重复（民事诉讼/公证）
   2) 兜底深色底，防止极短视口出现白边
   ============================================================ */
(function(){
  if(typeof THEMES!=='undefined'&&THEMES.length>=3){
    THEMES[1].short='民事诉讼法学';
    THEMES[2].short='公证制度';
  }
  document.documentElement.style.background='#050a16';
})();
