const form = document.getElementById("adminSetupForm");
const message = document.getElementById("setupMessage");
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async event => {
  event.preventDefault();
  message.textContent = "";
  submitButton.disabled = true;

  const values = Object.fromEntries(new FormData(form).entries());
  try {
    const response = await fetch("/api/admin/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values)
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || "Admin setup could not be completed.");
    }
    window.location.replace("/admin");
  } catch (error) {
    message.textContent = error.message || "Unable to contact the server. Please try again.";
    submitButton.disabled = false;
  }
});
