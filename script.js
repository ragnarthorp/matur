// Geymsla fyrir vörurnar
let items = JSON.parse(localStorage.getItem('morgunmatur_gogn')) || [];

// Fall sem bætir við nýrri vöru
function addItem() {
  const newItem = {
    id: Date.now(),
    name: "",
    price: 0,
    quantity: 1,
    serves: 1,
    weight: 100, // Heildarþyngd einingar í grömmum
    showNutrients: false,
    // Næringargildi í 100g
    kcal: 0, 
    fat: 0, 
    satFat: 0, 
    carbs: 0, 
    sugar: 0, 
    protein: 0, 
    salt: 0
  };
  items.push(newItem);
  render();
}

// Uppfærir gildi í fylkinu
function update(id, field, value) {
  items = items.map(i =>
    i.id === id ? { ...i, [field]: (field === 'name' ? value : Number(value) || 0) } : i
  );
  // Við köllum á calculate og renderStatus en ekki render() 
  // til að halda "focus" í input glugganum á meðan skrifað er.
  calculate();
  renderStatus();
  saveData();
}

// Opnar/lokar næringarhlutanum
function toggleNutrients(id) {
  items = items.map(i => i.id === id ? { ...i, showNutrients: !i.showNutrients } : i);
  render();
}

// Eyðir vöru
function removeItem(id) {
  items = items.filter(i => i.id !== id);
  render();
  saveData();
}

// Teiknar vörulistann
function render() {
  const container = document.getElementById("items");
  container.innerHTML = "";

  if (items.length === 0) {
    container.innerHTML = '<p class="empty">Engar vörur komnar á listann. Smelltu á "Bæta við vöru".</p>';
  }

  items.forEach(item => {
    const div = document.createElement("div");
    div.className = "item-row";
    
    div.innerHTML = `
      <div class="item-head">
        <input placeholder="Heiti vöru (t.d. Skinka)" value="${item.name}" 
          oninput="update(${item.id}, 'name', this.value)" 
          style="font-weight:800; border:none; font-size:1.2rem; background:transparent; outline:none; width:60%;">
        <div class="actions">
          <button class="secondary" onclick="toggleNutrients(${item.id})">
            ${item.showNutrients ? 'Loka næringu' : 'Næringargildi'}
          </button>
          <button class="secondary" onclick="removeItem(${item.id})" style="color:var(--danger)">Eyða</button>
        </div>
      </div>
      
      <div class="item-grid">
        <label><span>Verð (stk)</span><input type="number" value="${item.price}" oninput="update(${item.id}, 'price', this.value)"></label>
        <label><span>Fjöldi (stk)</span><input type="number" value="${item.quantity}" oninput="update(${item.id}, 'quantity', this.value)"></label>
        <label><span>Dugar f. (manns)</span><input type="number" value="${item.serves}" oninput="update(${item.id}, 'serves', this.value)"></label>
      </div>

      ${item.showNutrients ? `
        <div class="nutrient-editor" style="margin-top:20px; padding-top:15px; border-top:1px dashed var(--border);">
          <p style="font-size:0.85rem; font-weight:bold; margin-bottom:10px; color:var(--primary)">SKRÁ NÆRINGU Í 100G:</p>
          <div class="item-grid" style="grid-template-columns: repeat(4, 1fr);">
            <label><span>Heildarþyngd (g)</span><input type="number" value="${item.weight}" oninput="update(${item.id}, 'weight', this.value)"></label>
            <label><span>Orka (kcal)</span><input type="number" value="${item.kcal}" oninput="update(${item.id}, 'kcal', this.value)"></label>
            <label><span>Prótein (g)</span><input type="number" value="${item.protein}" oninput="update(${item.id}, 'protein', this.value)"></label>
            <label><span>Fita (g)</span><input type="number" value="${item.fat}" oninput="update(${item.id}, 'fat', this.value)"></label>
            <label><span>Kolvetni (g)</span><input type="number" value="${item.carbs}" oninput="update(${item.id}, 'carbs', this.value)"></label>
            <label><span>Sykur (g)</span><input type="number" value="${item.sugar}" oninput="update(${item.id}, 'sugar', this.value)"></label>
            <label><span>Mettuð fita</span><input type="number" value="${item.satFat}" oninput="update(${item.id}, 'satFat', this.value)"></label>
            <label><span>Salt (g)</span><input type="number" value="${item.salt}" oninput="update(${item.id}, 'salt', this.value)"></label>
          </div>
        </div>
      ` : ''}
    `;
    container.appendChild(div);
  });
  
  calculate();
  renderStatus();
}

// Stærðfræðin: Kostnaður og Næring
function calculate() {
  const guests = Number(document.getElementById("guests").value) || 1;
  let totalCost = 0;
  let capacities = [];
  let nut = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

  items.forEach(i => {
    totalCost += i.price * i.quantity;
    capacities.push(i.quantity * i.serves);
    
    // Næringarútreikningur: (Gildi/100) * Heildarþyngd allra eininga
    const factor = (i.quantity * i.weight) / 100;
    nut.kcal += i.kcal * factor;
    nut.protein += i.protein * factor;
    nut.carbs += i.carbs * factor;
    nut.fat += i.fat * factor;
  });

  const minCap = items.length ? Math.min(...capacities) : 0;
  const limitingIdx = capacities.indexOf(minCap);

  // Uppfæra tölur í viðmóti
  document.getElementById("totalCost").innerText = totalCost.toLocaleString() + " kr.";
  document.getElementById("costPerPerson").innerText = Math.round(totalCost / guests).toLocaleString() + " kr.";
  document.getElementById("capacity").innerText = minCap + " manns";
  
  const limitingEl = document.getElementById("limitingItem");
  limitingEl.innerText = (items[limitingIdx] && items[limitingIdx].name) ? items[limitingIdx].name : "—";

  // Uppfæra næringarsamantekt
  const nDiv = document.getElementById("nutrientTotals");
  if (items.length > 0) {
    nDiv.innerHTML = `
      <div class="stat-mini"><strong>Orka:</strong> ${Math.round(nut.kcal).toLocaleString()} kcal <small>(${Math.round(nut.kcal/guests)} pr. mann)</small></div>
      <div class="stat-mini"><strong>Prótein:</strong> ${Math.round(nut.protein)}g <small>(${Math.round(nut.protein/guests)}g pr. mann)</small></div>
      <div class="stat-mini"><strong>Kolvetni:</strong> ${Math.round(nut.carbs)}g <small>(${Math.round(nut.carbs/guests)}g pr. mann)</small></div>
      <div class="stat-mini"><strong>Fita:</strong> ${Math.round(nut.fat)}g <small>(${Math.round(nut.fat/guests)}g pr. mann)</small></div>
    `;
  } else {
    nDiv.innerHTML = '<p class="muted">Engar vörur skráðar.</p>';
  }
}

// Teiknar stöðuna í hliðarstikunni (Hvað vantar?)
function renderStatus() {
  const statusList = document.getElementById("statusList");
  const guests = Number(document.getElementById("guests").value) || 1;
  statusList.innerHTML = "";

  if (items.length === 0) {
    statusList.innerHTML = '<p class="empty">Bættu við vörum til að sjá stöðu.</p>';
    return;
  }

  items.forEach(i => {
    const total = i.quantity * i.serves;
    const isEnough = total >= guests;
    const diff = guests - total;

    const div = document.createElement("div");
    div.className = "status-card";
    div.style.borderLeftColor = isEnough ? "var(--success-text)" : "var(--danger)";
    
    div.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>${i.name || 'Ónefnd vara'}</strong>
        <span class="badge ${isEnough ? 'good' : 'bad'}">${isEnough ? 'Nóg' : 'Vantar'}</span>
      </div>
      <p style="margin:5px 0 0; font-size:0.8rem; color:var(--text-muted);">
        ${isEnough ? `Afgangur f. ${total - guests} manns` : `Kaupa þarf ${Math.ceil(diff / (i.serves || 1))} stk í viðbót`}
      </p>
    `;
    statusList.appendChild(div);
  });
}

// Vistar í vafra
function saveData() {
  localStorage.setItem('morgunmatur_gogn', JSON.stringify(items));
}

// Event Listeners
document.getElementById("addBtn").onclick = addItem;
document.getElementById("guests").oninput = () => { calculate(); renderStatus(); saveData(); };

// Ræsa kerfið
if (items.length === 0) {
  addItem(); 
} else {
  render();
}
// Bættu þessu falli við neðst í script.js skrána þína

function loadExampleData() {
  // Uppfæra fjölda gesta í 35
  const guestInput = document.getElementById("guests");
  guestInput.value = 35;

  // Gögnin byggð á upplýsingunum þínum
  const exampleItems = [
    {
      id: 1,
      name: "Gæðaegg meðalstór",
      price: 1335, // 18 stk pakki
      quantity: 2, // 36 egg (dugar f. 35 manns ef 1 egg á mann)
      serves: 18,
      weight: 1044, // 18 egg * ~58g
      showNutrients: true,
      kcal: 138,
      protein: 13.2,
      fat: 9.5,
      carbs: 0,
      sugar: 0,
      satFat: 2.6,
      salt: 0.4 // Áætlað salt í eggjum
    },
    {
      id: 2,
      name: "Ódýrt Brauðskinka",
      price: 366,
      quantity: 5, // 200g per pakki, 1kg samtals
      serves: 7, // ~28g (2 sneiðar) á mann
      weight: 200,
      showNutrients: true,
      kcal: 107,
      protein: 17,
      fat: 3,
      carbs: 3,
      sugar: 0.7,
      satFat: 0.1,
      salt: 2.9
    },
    {
      id: 3,
      name: "Myllu Lífskorn",
      price: 590,
      quantity: 4, // 450g per brauð
      serves: 9, // ~2 sneiðar á mann
      weight: 450,
      showNutrients: true,
      kcal: 243,
      protein: 13,
      fat: 6.2,
      carbs: 30,
      sugar: 0.8,
      satFat: 0.9,
      salt: 0.9
    },
    {
      id: 4,
      name: "Ota Haframjöl",
      price: 730,
      quantity: 1,
      serves: 36, // ~50g á mann í graut
      weight: 1800,
      showNutrients: true,
      kcal: 374,
      protein: 11,
      fat: 8,
      carbs: 60,
      sugar: 1.1,
      satFat: 1.5,
      salt: 0
    },
    {
      id: 5,
      name: "MS Góðostur 26%",
      price: 2280,
      quantity: 1,
      serves: 40, // ~23g á mann
      weight: 920,
      showNutrients: true,
      kcal: 330,
      protein: 25,
      fat: 26,
      carbs: 0,
      sugar: 0,
      satFat: 14,
      salt: 1.5
    },
    {
      id: 6,
      name: "Mjólka Kefír hreinn",
      price: 1745,
      quantity: 2, // 3kg samtals
      serves: 17, // ~85g á mann í graut eða skál
      weight: 1500,
      showNutrients: true,
      kcal: 63,
      protein: 3.4,
      fat: 3.9,
      carbs: 3.7,
      sugar: 3.7,
      satFat: 2.3,
      salt: 0.1
    },
    {
      id: 7,
      name: "Ódýrt berjablanda",
      price: 780,
      quantity: 1,
      serves: 35, // ~28g á mann (smá topping)
      weight: 1000,
      showNutrients: true,
      kcal: 53,
      protein: 1,
      fat: 0.5,
      carbs: 9,
      sugar: 7.5,
      satFat: 0.1,
      salt: 0
    }
  ];

  // Setja dæmið inn í kerfið
  items = exampleItems;
  
  // Vista og teikna upp nýju gögnin
  saveData();
  render();
  
  // Skrolla efst til að sjá niðurstöðurnar
  window.scrollTo({ top: 0, behavior: 'smooth' });
}