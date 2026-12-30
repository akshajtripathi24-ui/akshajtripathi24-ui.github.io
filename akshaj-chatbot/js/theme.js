// Sets the colors before the page is drawn, so it doesn't flash.
(function () {
  try {
    var id = JSON.parse(localStorage.getItem("akshaj-chatbot:current")) || "guest", s = JSON.parse(localStorage.getItem("akshaj-chatbot:settings:" + id)) || {};
    document.documentElement.dataset.theme = s.theme || "dark"; document.documentElement.dataset.size = s.size || "normal";
  } catch (e) { document.documentElement.dataset.theme = "dark"; }
})();
