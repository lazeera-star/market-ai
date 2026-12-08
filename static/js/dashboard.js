(function () {
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function parseJsonNode(id) {
    var node = document.getElementById(id);
    if (!node) return null;
    try {
      return JSON.parse(node.textContent || "{}");
    } catch (_err) {
      return null;
    }
  }

  window.addEventListener("DOMContentLoaded", function () {
    if (typeof window.Chart !== "undefined") {
      var segData = parseJsonNode("segments-chart-data");
      var segCanvas = document.getElementById("segments-chart");
      if (segCanvas && segData && Array.isArray(segData.labels) && segData.labels.length > 0) {
        new window.Chart(segCanvas, {
          type: "doughnut",
          data: {
            labels: segData.labels,
            datasets: [
              {
                data: segData.values,
                backgroundColor: ["#f59e0b", "#10b981", "#38bdf8", "#a855f7"],
                borderColor: "#12141a",
                borderWidth: 2,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: "#f4f4f5" } } },
          },
        });
      }

      var campData = parseJsonNode("campaigns-chart-data");
      var campCanvas = document.getElementById("campaigns-chart");
      if (campCanvas && campData && Array.isArray(campData.labels) && campData.labels.length > 0) {
        new window.Chart(campCanvas, {
          type: "bar",
          data: {
            labels: campData.labels,
            datasets: [
              { label: "Reach", data: campData.reach, backgroundColor: "#3f3f46" },
              { label: "Clicks", data: campData.clicks, backgroundColor: "#38bdf8" },
              { label: "Conversions", data: campData.conversions, backgroundColor: "#f59e0b" },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: "#f4f4f5" } } },
            scales: {
              x: { ticks: { color: "#b4b4bd" }, grid: { display: false } },
              y: { ticks: { color: "#b4b4bd" }, grid: { color: "rgba(255,255,255,0.08)" } },
            },
          },
        });
      }
    }

    var liveBox = document.getElementById("improve-live");
    var buttons = document.querySelectorAll("button[data-improve-id]");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!liveBox) return;
        var cid = btn.getAttribute("data-improve-id");
        var url = btn.getAttribute("data-improve-url");
        var csrf = btn.getAttribute("data-csrf") || "";

        liveBox.setAttribute("aria-busy", "true");
        liveBox.textContent = "";
        liveBox.appendChild(el("p", "loading-note", "Analyzing campaign stats with Gemini..."));
        btn.disabled = true;

        try {
          var res = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-CSRF-Token": csrf,
            },
            body: JSON.stringify({ campaign_id: Number(cid) }),
          });
          var data = await res.json();
          liveBox.textContent = "";
          if (!res.ok) {
            liveBox.appendChild(el("p", "flash flash-error", data.error || "Unable to analyze campaign."));
            return;
          }

          liveBox.appendChild(el("h3", "result-title", "Next Steps for " + (data.campaign_title || "Campaign")));
          var list = document.createElement("ol");
          list.className = "suggestion-list";
          (data.suggestions || []).forEach(function (tip) {
            var li = document.createElement("li");
            li.textContent = tip;
            list.appendChild(li);
          });
          liveBox.appendChild(list);
        } catch (_err) {
          liveBox.textContent = "";
          liveBox.appendChild(el("p", "flash flash-error", "Network error. Please retry."));
        } finally {
          liveBox.setAttribute("aria-busy", "false");
          btn.disabled = false;
        }
      });
    });
  });
})();
