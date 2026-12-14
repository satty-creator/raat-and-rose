// Product page: variant / colour / quantity / gift note / add to basket.
(function () {
  const variants = [
    { id: "case", label: "Pillowcase", sub: "£39", price: 39 },
    { id: "set",  label: "Beauty Sleep Ritual", sub: "With silk eye mask · £55", price: 55 },
  ];
  const colours = [
    { name: "Ivory",     hex: "#F1E8DA" },
    { name: "Dusk rose", hex: "#D9B3AA" },
    { name: "Midnight",  hex: "#2E2B4F" },
  ];
  const state = { variant: "case", colour: 0, qty: 1, gift: false, added: false };

  const $ = (id) => document.getElementById(id);
  const variantsEl = $("variants");
  const coloursEl = $("colours");

  variants.forEach((v) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "variant";
    b.innerHTML = '<span style="font-size:15px; font-weight:500">' + v.label +
      '</span><span style="font-size:13px; color:#6B5560">' + v.sub + "</span>";
    b.addEventListener("click", () => { state.variant = v.id; state.added = false; render(); });
    b.dataset.id = v.id;
    variantsEl.appendChild(b);
  });

  colours.forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.style.background = c.hex;
    b.setAttribute("aria-label", c.name);
    b.addEventListener("click", () => { state.colour = i; render(); });
    coloursEl.appendChild(b);
  });

  function current() { return variants.find((v) => v.id === state.variant); }

  function render() {
    const cur = current();
    $("price").textContent = "£" + cur.price;
    $("qty").textContent = state.qty;
    $("add").textContent = state.added ? "Added to your basket" : "Add to basket · £" + cur.price * state.qty;
    $("colour-name").textContent = colours[state.colour].name;

    [...variantsEl.children].forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === state.variant ? "true" : "false"));
    [...coloursEl.children].forEach((b, i) => b.setAttribute("aria-pressed", i === state.colour ? "true" : "false"));

    document.querySelectorAll("[data-for]").forEach((b) =>
      b.setAttribute("aria-pressed", (b.dataset.for === "gift") === state.gift ? "true" : "false"));
    $("gift-panel").hidden = !state.gift;
  }

  document.querySelectorAll("[data-for]").forEach((b) =>
    b.addEventListener("click", () => { state.gift = b.dataset.for === "gift"; render(); }));

  $("inc").addEventListener("click", () => { state.qty++; state.added = false; render(); });
  $("dec").addEventListener("click", () => { state.qty = Math.max(1, state.qty - 1); state.added = false; render(); });

  const note = $("note");
  note.addEventListener("input", () => { $("note-left").textContent = 150 - note.value.length; });

  $("add").addEventListener("click", () => {
    state.added = true;
    render();
    window.rrTrack && window.rrTrack("add_to_basket", {
      variant: state.variant,
      colour: colours[state.colour].name,
      qty: state.qty,
      gift: state.gift,
      value: current().price * state.qty,
    });
  });

  render();
})();
