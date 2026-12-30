// The itch.io Winter Sale ends at the same instant in every time zone.
// Keep regular prices in the static page so a script failure can't extend the sale.
(function () {
  "use strict";

  var ends = Date.parse("2027-01-05T18:00:00Z");
  if (Date.now() >= ends) return;

  var prices = document.querySelectorAll("[data-sale-price]");
  var regular = Array.from(prices, function (price) { return price.textContent; });
  var timer;

  function showSale(active) {
    document.documentElement.classList.toggle("winter-sale", active);
    prices.forEach(function (price, i) {
      price.textContent = active ? price.dataset.salePrice : regular[i];
    });
    document.querySelectorAll(".sale-badge").forEach(function (badge) {
      badge.hidden = !active;
    });

    // Keep the search engine answer identical to the translated FAQ.
    var faq = document.getElementById("ld-faq");
    var price = document.querySelector(".faq-list [data-sale-price]");
    if (faq && price) {
      var details = price.closest("details");
      var data = JSON.parse(faq.textContent);
      var question = data.mainEntity.find(function (item) {
        return item.name === details.querySelector("summary").textContent;
      });
      if (question) {
        question.acceptedAnswer.text = details.querySelector("p").textContent;
        faq.textContent = JSON.stringify(data);
      }
    }
  }

  function checkEnd() {
    clearTimeout(timer);
    var remaining = ends - Date.now();
    if (remaining > 0) {
      // Cap the delay to avoid timer overflow on a device with a slow clock.
      timer = setTimeout(checkEnd, Math.min(remaining, 86400000));
      return;
    }
    showSale(false);
    window.removeEventListener("pageshow", checkEnd);
    document.removeEventListener("visibilitychange", checkEnd);
  }

  showSale(true);
  window.addEventListener("pageshow", checkEnd);
  document.addEventListener("visibilitychange", checkEnd);
  checkEnd();
})();
