const dutch = {
  "Australian Grand Prix": "Australië", "Chinese Grand Prix": "China", "Japanese Grand Prix": "Japan",
  "Miami Grand Prix": "Miami", "Canadian Grand Prix": "Canada", "Monaco Grand Prix": "Monaco",
  "Barcelona Grand Prix": "Barcelona", "Austrian Grand Prix": "Oostenrijk", "British Grand Prix": "Groot-Brittannië",
  "Belgian Grand Prix": "België", "Hungarian Grand Prix": "Hongarije", "Dutch Grand Prix": "Nederland",
  "Italian Grand Prix": "Italië", "Spanish Grand Prix": "Spanje", "Azerbaijan Grand Prix": "Azerbeidzjan",
  "Bahrain Grand Prix in Malaysia": "Bahrein (Maleisië)", "Singapore Grand Prix": "Singapore",
  "United States Grand Prix": "Verenigde Staten", "Mexico City Grand Prix": "Mexico", "Brazilian Grand Prix": "Brazilië",
  "Las Vegas Grand Prix": "Las Vegas", "Qatar Grand Prix": "Qatar", "Abu Dhabi Grand Prix": "Abu Dhabi",
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
if(typeof module!=="undefined") module.exports={dutch,esc}
