const firebaseConfig = {
  apiKey: "AIzaSyA-A1nf2_VRKrxfpO5fQLvN9rXpIgjRN8Y",
  authDomain: "library-b99c4.firebaseapp.com",
  databaseURL: "https://library-b99c4-default-rtdb.firebaseio.com",
  projectId: "library-b99c4",
  storageBucket: "library-b99c4.firebasestorage.app",
  messagingSenderId: "57106241347",
  appId: "1:57106241347:web:9054679f9d3e6d8fea81f6",
  measurementId: "G-NWGP0M7NYW"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

document.getElementById('memoDate').value = new Date().toISOString().substring(0, 10);
let products = JSON.parse(localStorage.getItem('products')) || [];
let salesLog = JSON.parse(localStorage.getItem('salesLog')) || [];
let cart = [];

db.ref('products').on('value', snapshot => {
    let cloudData = snapshot.val();
    if(cloudData) { products = cloudData; localStorage.setItem('products', JSON.stringify(products)); }
});

function searchStockItems() {
    let query = document.getElementById('searchProduct').value.toUpperCase();
    let dropdown = document.getElementById('searchResultDropdown');
    if(!query) { dropdown.style.display = 'none'; return; }
    dropdown.innerHTML = "";
    
    products.forEach((p, index) => {
        if(p.name.toUpperCase().includes(query) || p.barcode.toUpperCase().includes(query)) {
            dropdown.innerHTML += `
                <div style="padding:10px; border-bottom:1px solid #eee; cursor:pointer;" onclick="addtoCart(${index})">
                    <span><b>${p.name}</b> - রেঞ্জ: ৳${p.sellRange} [স্টক: ${p.qty} পিস]</span>
                </div>`;
        }
    });
    dropdown.style.display = 'block';
}

function addtoCart(index) {
    let p = products[index];
    if(p.qty <= 0) { alert("স্টকে নেই!"); return; }
    
    let existing = cart.find(item => item.productIndex === index);
    if(!existing) {
        let basePrice = parseFloat(p.sellRange.split('-')[0]) || p.buyPrice;
        cart.push({ productIndex: index, name: p.name, unitType: 'পিস', qty: 1, singlePrice: basePrice, sellPrice: basePrice });
    }
    document.getElementById('searchResultDropdown').style.display = 'none';
    document.getElementById('searchProduct').value = "";
    renderCartTable();
}

function renderCartTable() {
    let tbody = document.getElementById('cartTableBody');
    tbody.innerHTML = "";
    cart.forEach((item, index) => {
        let multiplier = item.unitType === 'ডজন' ? 12 : (item.unitType === 'সেট' ? 2 : 1);
        item.sellPrice = item.singlePrice * multiplier;
        let totalRowAmount = item.qty * item.sellPrice;

        tbody.innerHTML += `
            <tr>
                <td>${item.name}</td>
                <td>
                    <select onchange="cart[${index}].unitType = this.value; renderCartTable();">
                        <option value="পিস" ${item.unitType === 'পিস'?'selected':''}>পিস</option>
                        <option value="ডজন" ${item.unitType === 'ডজন'?'selected':''}>ডজন</option>
                        <option value="সেট" ${item.unitType === 'সেট'?'selected':''}>সেট</option>
                    </select>
                </td>
                <td><input type="number" value="${item.qty}" min="1" style="width:60px;" oninput="cart[${index}].qty = parseInt(this.value) || 1; renderCartTable();"></td>
                <td><input type="number" value="${item.sellPrice}" style="width:80px;" oninput="cart[${index}].sellPrice = parseFloat(this.value) || 0; updateManualPrice(${index});"></td>
                <td>৳ ${totalRowAmount}</td>
                <td><button class="btn-danger" onclick="cart.splice(${index},1); renderCartTable();">বাদ</button></td>
            </tr>`;
    });
}

function updateManualPrice(index) {
    let item = cart[index];
    let multiplier = item.unitType === 'ডজন' ? 12 : (item.unitType === 'সেট' ? 2 : 1);
    item.singlePrice = item.sellPrice / multiplier;
    renderCartTable();
}

function checkoutAndPrint() {
    if(cart.length === 0) { alert("কার্ট খালি!"); return; }
    let date = document.getElementById('memoDate').value;
    let discountPercent = parseFloat(document.getElementById('cartDiscountPercent').value) || 0;

    let subTotal = 0, totalProfit = 0, stockShortage = false;
    let memoTbody = document.getElementById('memoTableBody');
    memoTbody.innerHTML = "";

    cart.forEach(item => {
        let originalProd = products[item.productIndex];
        let multiplier = item.unitType === 'ডজন' ? 12 : (item.unitType === 'সেট' ? 2 : 1);
        let totalPiecesNeeded = item.qty * multiplier;

        if(originalProd.qty < totalPiecesNeeded) { alert(`দুঃখিত! ${item.name} পর্যাপ্ত স্টকে নেই!`); stockShortage = true; return; }
        
        let itemTotal = item.qty * item.sellPrice;
        subTotal += itemTotal;
        totalProfit += (itemTotal - (originalProd.buyPrice * totalPiecesNeeded));

        memoTbody.innerHTML += `<tr><td>${item.name}</td><td>${item.qty} ${item.unitType}</td><td>৳ ${item.sellPrice}</td><td>৳ ${itemTotal}</td></tr>`;
        
        originalProd.qty -= totalPiecesNeeded;
        originalProd.sold = (originalProd.sold || 0) + totalPiecesNeeded;
    });

    if(stockShortage) return;

    let discountTk = Math.round((subTotal * discountPercent) / 100);
    let grandTotal = subTotal - discountTk;

    document.getElementById('mDate').innerText = date;
    document.getElementById('memoSubTotal').innerText = subTotal;
    document.getElementById('memoDiscountRate').innerText = discountPercent;
    document.getElementById('memoDiscountAmount').innerText = discountTk;
    document.getElementById('memoGrandTotal').innerText = grandTotal;

    salesLog.push({ date, total: grandTotal, profit: (totalProfit - discountTk) });
    localStorage.setItem('salesLog', JSON.stringify(salesLog));
    localStorage.setItem('products', JSON.stringify(products));

    db.ref('salesLog').set(salesLog);
    db.ref('products').set(products);

    document.getElementById('printarea').style.display = 'block';
    window.print();
    cart = []; renderCartTable();
    document.getElementById('cartDiscountPercent').value = "0";
}