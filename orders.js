// ১. ফায়ারবেস কনফিগারেশন (sell.js এর মতো আপনার ডাটাবেজের সঠিক কি-গুলো এখানে বসাবেন)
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

// ফায়ারবেস ইনিশিয়ালাইজেশন
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

// গ্লোবাল ভেরিয়েবল (সার্চ ফিল্টার করার জন্য)
let allPendingOrders = [];
let allDeliveredOrders = [];

// ২. পেজ লোড হওয়ার সাথে সাথে ফায়ারবেস থেকে লাইভ অর্ডার ডেটা লোড করা
window.onload = function() {
    fetchOrdersData();
};

function fetchOrdersData() {
    // ফায়ারবেসের 'orders' নোড থেকে রিয়েল-টাইম ডেটা রিড করা
    db.ref('orders').on('value', (snapshot) => {
        allPendingOrders = [];
        allDeliveredOrders = [];
        
        if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
                let order = childSnapshot.val();
                order.key = childSnapshot.key; // ফায়ারবেসের ইউনিক অর্ডার আইডি
                
                // স্ট্যাটাস অনুযায়ী পেন্ডিং এবং ডেলিভারি লিস্ট আলাদা করা
                if (order.status === 'delivered') {
                    allDeliveredOrders.push(order);
                } else {
                    allPendingOrders.push(order); // 'pending' বা অন্য কোনো স্ট্যাটাস হলে
                }
            });
        }
        // টেবিল দুটিকে স্ক্রিনে রেন্ডার করা
        renderTables(allPendingOrders, allDeliveredOrders);
    });
}

// ৩. স্ক্রিনে পেন্ডিং ও ডেলিভারি টেবিল তৈরি করার ফাংশন
function renderTables(pendingList, deliveredList) {
    // পেন্ডিং টেবিল বডি
    const pendingTbody = document.getElementById('orderTableBody');
    pendingTbody.innerHTML = '';
    
    pendingList.forEach(order => {
        const due = (parseFloat(order.totalPrice) || 0) - (parseFloat(order.advance) || 0);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${order.key.substring(0, 6)}...</strong></td>
            <td>${order.customerName || order.name || 'N/A'}<br><small style="color:#7f8c8d">${order.customerPhone || order.phone || ''}</small></td>
            <td>${order.orderDetails || order.details || ''}</td>
            <td>${order.companyName || order.company || 'N/A'}</td>
            <td>৳ ${order.totalPrice || 0}</td>
            <td>৳ ${order.advance || 0}</td>
            <td style="color: #e67e22; font-weight: bold;">৳ ${due}</td>
            <td>${order.date || ''}</td>
            <td>
                <button onclick="printOrderMemo('${order.key}', 'pending')" style="background:#3498db; color:white; padding:4px 8px; font-size:12px; border:none; cursor:pointer; margin-right:5px;">মেমো</button>
                <button onclick="markAsDelivered('${order.key}')" style="background:#2ecc71; color:white; padding:4px 8px; font-size:12px; border:none; cursor:pointer;">ডেলিভারি</button>
            </td>
        `;
        pendingTbody.appendChild(tr);
    });

    // ডেলিভারি সম্পন্ন টেবিল বডি
    const deliveredTbody = document.getElementById('deliveredTableBody');
    deliveredTbody.innerHTML = '';
    
    deliveredList.forEach(order => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${order.key.substring(0, 6)}...</strong></td>
            <td>${order.customerName || order.name || 'N/A'}<br><small style="color:#7f8c8d">${order.customerPhone || order.phone || ''}</small></td>
            <td>${order.orderDetails || order.details || ''}</td>
            <td>৳ ${order.totalPrice || 0}</td>
            <td>৳ ${order.discount || 0}</td>
            <td style="color:#2ecc71; font-weight:bold;">৳ ${order.finalPaid || order.totalPrice || 0}</td>
            <td>${order.deliveryDate || order.date || ''}</td>
            <td><span style="background:#2ecc71; color:white; padding:2px 6px; font-size:11px; border-radius:3px;">ডেলিভার্ড</span></td>
        `;
        deliveredTbody.appendChild(tr);
    });
}

// ৪. ইনপুট ফর্মে দাম ও অগ্রিম লেখার সময় অটো বাকি (Due) হিসাব করার লজিক
function calculateDue() {
    const total = parseFloat(document.getElementById('oTotalPrice').value) || 0;
    const advance = parseFloat(document.getElementById('oAdvance').value) || 0;
    const due = total - advance;
    document.getElementById('oDue').value = `বাকি টাকা: ৳ ${due}`;
}

// ৫. নতুন অগ্রিম অর্ডার ফায়ারবেসে সেভ করার ফাংশন
function saveOrder() {
    const name = document.getElementById('oName').value.trim();
    const phone = document.getElementById('oPhone').value.trim();
    const details = document.getElementById('oDetails').value.trim();
    const company = document.getElementById('oCompany').value.trim();
    const totalPrice = parseFloat(document.getElementById('oTotalPrice').value) || 0;
    const advance = parseFloat(document.getElementById('oAdvance').value) || 0;
    const date = document.getElementById('oDate').value || new Date().toISOString().split('T')[0];

    if (!name || !phone || !details) {
        alert('দয়া করে কাস্টমারের নাম, ফোন নাম্বার এবং পণ্যের বিবরণ অবশ্যই লিখুন!');
        return;
    }

    const orderData = {
        customerName: name,
        customerPhone: phone,
        orderDetails: details,
        companyName: company,
        totalPrice: totalPrice,
        advance: advance,
        date: date,
        status: 'pending' // শুরুতে স্ট্যাটাস পেন্ডিং থাকবে
    };

    // ফায়ারবেসে পুশ করা
    const newOrderRef = db.ref('orders').push();
    newOrderRef.set(orderData).then(() => {
        alert('অর্ডারটি সফলভাবে সেভ হয়েছে!');
        // ফর্ম ক্লিয়ার করা
        document.getElementById('oName').value = '';
        document.getElementById('oPhone').value = '';
        document.getElementById('oDetails').value = '';
        document.getElementById('oCompany').value = '';
        document.getElementById('oTotalPrice').value = '';
        document.getElementById('oAdvance').value = '';
        document.getElementById('oDue').value = 'বাকি টাকা: ৳ ০';
    }).catch(error => {
        alert('ত্রুটি: ' + error.message);
    });
}

// 🔎 ৬. কাস্টমার লাইভ সার্চ ইঞ্জিন (নাম, ফোন নাম্বার বা আইডি দিয়ে একসাথে দুই টেবিল ফিল্টার হবে)
function filterBothTables() {
    const keyword = document.getElementById('orderSearch').value.toLowerCase().trim();

    // কি-ওয়ার্ড খালি হলে আসল লিস্ট রেন্ডার হবে
    if (keyword === '') {
        renderTables(allPendingOrders, allDeliveredOrders);
        return;
    }

    // পেন্ডিং লিস্ট ফিল্টার
    const filteredPending = allPendingOrders.filter(order => {
        const id = order.key ? order.key.toLowerCase() : '';
        const name = (order.customerName || order.name || '').toLowerCase();
        const phone = (order.customerPhone || order.phone || '').toLowerCase();
        return id.includes(keyword) || name.includes(keyword) || phone.includes(keyword);
    });

    // ডেলিভারি লিস্ট ফিল্টার
    const filteredDelivered = allDeliveredOrders.filter(order => {
        const id = order.key ? order.key.toLowerCase() : '';
        const name = (order.customerName || order.name || '').toLowerCase();
        const phone = (order.customerPhone || order.phone || '').toLowerCase();
        return id.includes(keyword) || name.includes(keyword) || phone.includes(keyword);
    });

    // ফিল্টার করা ডেটা স্ক্রিনে দেখানো
    renderTables(filteredPending, filteredDelivered);
}

// ৭. পেন্ডিং অর্ডারকে ডেলিভারি সম্পন্ন (Mark as Delivered) করার লজিক
function markAsDelivered(key) {
    const discount = parseFloat(prompt("ডেলিভারির সময় কোনো বিশেষ ডিসকাউন্ট দিতে চান? (না থাকলে 0 লিখুন):", "0")) || 0;
    
    db.ref('orders/' + key).once('value').then((snapshot) => {
        if (snapshot.exists()) {
            const order = snapshot.val();
            const dueAmount = (parseFloat(order.totalPrice) || 0) - (parseFloat(order.advance) || 0);
            const finalPaid = dueAmount - discount;

            // স্ট্যাটাস এবং নতুন ট্রানজেকশন ডেটা আপডেট
            db.ref('orders/' + key).update({
                status: 'delivered',
                discount: discount,
                finalPaid: finalPaid,
                deliveryDate: new Date().toISOString().split('T')[0]
            }).then(() => {
                alert('অর্ডারটি ডেলিভারি সম্পন্ন তালিকায় স্থানান্তরিত হয়েছে!');
            });
        }
    });
}

// 🖨️ ৮. নির্দিষ্ট অর্ডারের জন্য ১-পেজের মেমো প্রিন্ট করার লজিক
function printOrderMemo(key, type) {
    const orderList = type === 'delivered' ? allDeliveredOrders : allPendingOrders;
    const order = orderList.find(item => item.key === key);

    if (!order) return;

    const due = (parseFloat(order.totalPrice) || 0) - (parseFloat(order.advance) || 0);

    // মেমোর এইচটিএমএল ফিল্ডগুলোতে ডেটা পুশ করা
    document.getElementById('orId').innerText = key.substring(0, 8).toUpperCase();
    document.getElementById('orDate').innerText = order.date || '';
    document.getElementById('orName').innerText = order.customerName || order.name || '---';
    document.getElementById('orPhone').innerText = order.customerPhone || order.phone || '---';
    document.getElementById('orDetails').innerText = order.orderDetails || order.details || '---';
    document.getElementById('orCompany').innerText = order.companyName || order.company || '---';
    
    document.getElementById('orTotalPrice').innerText = (parseFloat(order.totalPrice) || 0).toFixed(2);
    document.getElementById('orAdvance').innerText = (parseFloat(order.advance) || 0).toFixed(2);
    document.getElementById('orDiscount').innerText = (parseFloat(order.discount) || 0).toFixed(2);
    
    const finalPaid = type === 'delivered' ? (order.finalPaid || due) : due;
    document.getElementById('orFinalPaid').innerText = parseFloat(finalPaid).toFixed(2);

    // মেমো টাইটেল সেট
    document.getElementById('memoTitleType').innerText = type === 'delivered' ? "ডেলিভারি রসিদ" : "অর্ডার বুকিং রসিদ";

    // প্রিন্ট করা
    const printArea = document.getElementById('printarea');
    printArea.style.display = 'block';
    window.print();

    setTimeout(() => {
        printArea.style.display = 'none';
    }, 1000);
}