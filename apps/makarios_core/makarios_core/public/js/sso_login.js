// Offers "Sign in with Makarios" above the password form on the site's login page.
(function () {
  if (location.pathname !== "/login") return;
  fetch("/api/method/makarios_core.sso.portal")
    .then((res) => (res.ok ? res.json() : {}))
    .then(({ message }) => {
      const form = document.querySelector(".for-login .login-content") || document.querySelector(".for-login");
      if (!message || !form) return;
      const link = document.createElement("a");
      link.href = message;
      link.textContent = "Sign in with Makarios";
      link.className = "btn btn-primary btn-sm btn-block";
      link.style.marginBottom = "16px";
      form.prepend(link);
    });
})();
