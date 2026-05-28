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

const IMGBB_API_KEY = "2f0f5ccc79557e70b1bed84c13148b6b"; 
let products = JSON.parse(localStorage.getItem('products')) || [];

function syncFromCloud() {
    db.ref('products').once('value').then(snapshot => {
        let cloudData = snapshot.val();
        if(cloudData && Array.isArray(cloudData)) {
            products = cloudData;
            localStorage.setItem('products', JSON.stringify(products));
            renderStockTable();
        }
    }).catch(err => console.log("Sync failed: ", err));
}
syncFromCloud();

function renderStockTable() {
    let tbody = document.getElementById('stockTableBody');
    tbody.innerHTML = "";
    products.forEach((p, index) => {
        let currentImg = p.img ? p.img : 'https://via.placeholder.com/40';
        tbody.innerHTML += `
            <tr>
                <td><img src="${currentImg}" class="product-img" onerror="this.src='https://via.placeholder.com/40'"></td>
                <td><b>${p.barcode || '(বারকোড নেই)'}</b><br>${p.name}</td>
                <td>${p.company || 'N/A'}</td>
                <td>${p.qty} পিস</td>
                <td>${p.sold || 0} পিস</td>
                <td>৳ ${p.buyPrice}</td>
                <td>৳ ${p.sellRange}</td>
                <td>
                    <button class="btn-edit" onclick="editProduct(${index})">এডিট</button>
                    <button class="btn-danger" onclick="deleteProduct(${index})">ডিলিট</button>
                </td>
            </tr>
        `;
    });
}

async function saveProduct() {
    let name = document.getElementById('pName').value;
    let barcode = document.getElementById('pBarcode').value || '(বারকোড নেই)';
    let company = document.getElementById('pCompany').value || 'N/A';
    let qty = parseInt(document.getElementById('pQty').value) || 0;
    let buyPrice = parseFloat(document.getElementById('pBuyPrice').value) || 0;
    let sellRange = document.getElementById('pSellRange').value;
    let imageInput = document.getElementById('pImage');
    let editIndex = document.getElementById('editIndex').value;

    if(!name || !sellRange || qty <= 0 || buyPrice <= 0) { alert("সব তথ্য পূরণ করুন!"); return; }

    let saveBtn = document.getElementById('saveBtn');
    let originalText = saveBtn.innerText;
    saveBtn.innerText = "ছবি আপলোড ও ক্লাউড সিঙ্ক হচ্ছে...";
    saveBtn.disabled = true;

    let imageUrl = 'https://via.placeholder.com/40';
    if(editIndex !== "" && products[editIndex]) imageUrl = products[editIndex].img || imageUrl;

    if (imageInput.files && imageInput.files[0]) {
        let formData = new FormData();
        formData.append("image", imageInput.files[0]);
        try {
            let response = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, { method: "POST", body: formData });
            let result = await response.json();
            if(result.success) imageUrl = result.data.url;
        } catch (e) { console.error(e); }
    }

    let productData = { barcode, name, company, qty, sold: 0, buyPrice, sellRange, img: imageUrl };

    if(editIndex === "") {
        products.push(productData);
    } else {
        productData.sold = products[editIndex].sold || 0;
        products[editIndex] = productData;
    }

    localStorage.setItem('products', JSON.stringify(products));
    db.ref('products').set(products).then(() => alert("ক্লাউডে সফলভাবে সেভ হয়েছে!"));

    saveBtn.innerText = originalText;
    saveBtn.disabled = false;
    clearStockForm();
    renderStockTable();
}

function editProduct(index) {
    let p = products[index];
    document.getElementById('pName').value = p.name;
    document.getElementById('pBarcode').value = p.barcode === '(বারকোড নেই)' ? '' : p.barcode;
    document.getElementById('pCompany').value = p.company;
    document.getElementById('pQty').value = p.qty;
    document.getElementById('pBuyPrice').value = p.buyPrice;
    document.getElementById('pSellRange').value = p.sellRange;
    document.getElementById('editIndex').value = index;
    document.getElementById('formTitle').innerText = "পণ্য সংশোধন (Edit Mode)";
    document.getElementById('saveBtn').innerText = "আপডেট করুন";
    document.getElementById('cancelBtn').style.display = "inline-block";
}

function deleteProduct(index) {
    if(confirm("মুছে ফেলতে চান?")) {
        products.splice(index, 1);
        localStorage.setItem('products', JSON.stringify(products));
        db.ref('products').set(products);
        renderStockTable();
    }
}

function clearStockForm() {
    document.getElementById('pName').value = ""; document.getElementById('pBarcode').value = ""; document.getElementById('pCompany').value = "";
    document.getElementById('pQty').value = ""; document.getElementById('pBuyPrice').value = ""; document.getElementById('pSellRange').value = "";
    document.getElementById('editIndex').value = ""; document.getElementById('pImage').value = "";
    document.getElementById('formTitle').innerText = "নতুন পণ্য স্টকে যুক্ত করুন";
    document.getElementById('saveBtn').innerText = "স্টকে যুক্ত করুন";
    document.getElementById('cancelBtn').style.display = "none";
}
renderStockTable();