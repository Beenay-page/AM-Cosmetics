// Global cart helper
(function(){
  function getCart(){
    try{ return JSON.parse(localStorage.getItem('cart')) || []; }catch(e){ return []; }
  }
  function saveCart(cart){
    try{ localStorage.setItem('cart', JSON.stringify(cart)); dispatchUpdate(); }catch(e){}
  }
  function dispatchUpdate(){
    window.dispatchEvent(new CustomEvent('cartUpdated', {detail:{count:getCart().reduce((s,i)=>s+(i.qty||1),0)}}));
  }
  function addToCart(item){
    if(!item) return;
    const cart = getCart();
    // Prefer id if given, fallback to name
    const key = item.id || item.sku || item.name;
    const existing = cart.find(c => (c.id||c.sku||c.name) === key);
    if(existing){ existing.qty = (existing.qty||1) + (item.qty||1); }
    else { cart.push(Object.assign({qty: item.qty||1}, item)); }
    saveCart(cart);
  }
  function removeFromCart(key){
    const cart = getCart();
    const newCart = cart.filter(c => (c.id||c.sku||c.name) !== key);
    saveCart(newCart);
  }
  function clearCart(){ saveCart([]); }
  function updateBadge(){
    const count = getCart().reduce((s,i)=>s+(i.qty||1),0);
    const els = document.querySelectorAll('.cart-count, #cart-count');
    els.forEach(el=> el.textContent = count);
  }
  // update badge on load and when storage changes
  window.addEventListener('storage', updateBadge);
  window.addEventListener('cartUpdated', updateBadge);
  document.addEventListener('DOMContentLoaded', ()=>{ updateBadge(); });

  // expose API
  window.Cart = { getCart, saveCart, addToCart, removeFromCart, clearCart };
})();
