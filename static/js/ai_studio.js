(function () {
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function renderCaptions(container, data) {
    var captions = Array.isArray(data.captions) ? data.captions : [];
    var hashtags = Array.isArray(data.hashtags) ? data.hashtags.join(" ") : "";

    if (captions.length === 0) {
      container.appendChild(el("p", "muted", "No captions returned. Try again."));
      return;
    }

    captions.forEach(function (cap, idx) {
      var card = el("article", "result-item");
      card.appendChild(el("h3", "result-title", "Option " + (idx + 1)));
      card.appendChild(el("p", "result-body", cap));
      if (hashtags) {
        card.appendChild(el("p", "result-meta", hashtags));
      }
      container.appendChild(card);
    });
  }

  function renderCampaign(container, data) {
    var title = data.campaign_title || "7-Day Campaign Plan";
    container.appendChild(el("h3", "result-title", title));
    var days = Array.isArray(data.days) ? data.days : [];
    days.forEach(function (d) {
      var card = el("article", "result-item");
      card.appendChild(el("p", "result-meta", (d.day || "Day") + " · " + (d.channel || "WhatsApp")));
      card.appendChild(el("p", "result-body", d.action || ""));
      if (d.message_idea) {
        card.appendChild(el("p", "muted", "Copy idea: " + d.message_idea));
      }
      container.appendChild(card);
    });
  }

  function renderSegments(container, data) {
    var segments = Array.isArray(data.segments) ? data.segments : [];
    segments.forEach(function (seg) {
      var card = el("article", "result-item");
      card.appendChild(el("h3", "result-title", seg.name || "Customer Group"));
      card.appendChild(el("p", "result-meta", "Preferred channel: " + (seg.preferred_channel || "WhatsApp")));
      card.appendChild(el("p", "result-body", seg.description || ""));
      container.appendChild(card);
    });
  }

  function renderOffers(container, data) {
    var offers = Array.isArray(data.offers) ? data.offers : [];
    offers.forEach(function (off) {
      var card = el("article", "result-item");
      card.appendChild(el("p", "result-meta", (off.segment_name || "All Buyers") + " · Code: " + (off.promo_code || "")));
      card.appendChild(el("h3", "result-title", (off.title || "Offer") + " (" + (off.discount_text || "") + ")"));
      card.appendChild(el("p", "result-body", off.rationale || ""));
      container.appendChild(card);
    });
  }

  var forms = document.querySelectorAll("form[data-ai-endpoint]");
  forms.forEach(function (form) {
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      var endpoint = form.getAttribute("data-ai-endpoint");
      var mode = form.getAttribute("data-ai-mode");
      var resultBox = document.getElementById(form.getAttribute("data-target-id"));
      var submitBtn = form.querySelector('button[type="submit"]');
      if (!endpoint || !resultBox) return;

      var formData = new FormData(form);
      var csrfToken = formData.get("csrf_token") || "";
      var payload = {};
      formData.forEach(function (value, key) {
        if (key !== "csrf_token") payload[key] = value;
      });

      resultBox.setAttribute("aria-busy", "true");
      resultBox.textContent = "";
      resultBox.appendChild(el("p", "loading-note", "Generating with Gemini AI..."));
      if (submitBtn) submitBtn.disabled = true;

      try {
        var res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": String(csrfToken),
          },
          body: JSON.stringify(payload),
        });
        var data = await res.json();
        resultBox.textContent = "";
        if (!res.ok) {
          resultBox.appendChild(el("p", "flash flash-error", data.error || "Unable to generate content."));
          return;
        }
        if (mode === "captions") renderCaptions(resultBox, data);
        else if (mode === "campaigns") renderCampaign(resultBox, data);
        else if (mode === "segments") renderSegments(resultBox, data);
        else if (mode === "offers") renderOffers(resultBox, data);
      } catch (_err) {
        resultBox.textContent = "";
        resultBox.appendChild(el("p", "flash flash-error", "Network error. Please retry."));
      } finally {
        resultBox.setAttribute("aria-busy", "false");
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  });
})();
