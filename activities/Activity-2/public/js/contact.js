const form = document.getElementById("contactForm");
const status = document.getElementById("contactStatus");
const submitButton = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async event => {
  event.preventDefault();
  status.textContent = "";
  status.classList.remove("is-success", "is-error");
  submitButton.disabled = true;

  const body = Object.fromEntries(new FormData(form).entries());
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.message || (result.errors && result.errors.join(" ")) || "Unable to send your message.");
    }

    form.reset();
    status.textContent = "Your message was sent to the admin. The admin can reply using the email address you provided.";
    status.classList.add("is-success");
  } catch (error) {
    status.textContent = error.message || "Unable to send your message. Please try again.";
    status.classList.add("is-error");
  } finally {
    submitButton.disabled = false;
  }
});
