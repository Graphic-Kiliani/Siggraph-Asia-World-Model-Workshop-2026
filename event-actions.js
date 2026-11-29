(() => {
  const actions = document.querySelector(".event-actions");
  const menus = [...actions.querySelectorAll("details.action-menu")];
  const close = (except) => menus.forEach(menu => { if (menu !== except) menu.open = false; });
  menus.forEach(menu => menu.addEventListener("toggle", () => {
    if (menu.open) close(menu);
  }));
  document.addEventListener("click", event => {
    if (!actions.contains(event.target)) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const open = menus.find(menu => menu.open);
    if (open) {
      close();
      open.querySelector("summary").focus();
    }
  });
  const button = actions.querySelector("[data-copy]");
  const field = actions.querySelector(".share-url");
  button.addEventListener("click", async () => {
    const status = actions.querySelector("[role=status]");
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = "Link copied.";
    } catch {
      field.focus();
      field.select();
      try {
        status.textContent = document.execCommand("copy") ? "Link copied." : "Select and copy the link above.";
      } catch { status.textContent = "Select and copy the link above."; }
    }
  });
  const embeddedPoster = document.getElementById("poster-file");
  if (embeddedPoster) {
    document.querySelectorAll("a[data-poster]").forEach(link => {
      link.href = embeddedPoster.href;
      link.download = embeddedPoster.download;
    });
  }
})();
