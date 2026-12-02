// Expand the selected batch without leaving the weekly reports page.
document.querySelectorAll(".weekly-toggle").forEach(button => {
  button.addEventListener("click", () => {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    const expanded = button.getAttribute("aria-expanded") === "true";

    button.setAttribute("aria-expanded", String(!expanded));
    panel.hidden = expanded;
    button.textContent = button.textContent.replace(
      expanded ? "Hide files" : "View files",
      expanded ? "View files" : "Hide files"
    );
  });
});
