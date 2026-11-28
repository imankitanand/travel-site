import type { Airport } from "./types";

// Hand-picked starter list: India's busiest airports plus the international
// airports Indian travellers fly to most. Coordinates are approximate (±1 km),
// which is enough for the nearby-airport radius. Swap for the full
// OurAirports dataset when we need wider coverage.
export const AIRPORTS: Airport[] = [
  { code: "DEL", city: "Delhi", name: "Indira Gandhi International", country: "IN", lat: 28.5562, lon: 77.1, hub: true },
  { code: "HDO", city: "Ghaziabad", name: "Hindon", country: "IN", lat: 28.7069, lon: 77.3589 },
  { code: "BOM", city: "Mumbai", name: "Chhatrapati Shivaji Maharaj International", country: "IN", lat: 19.0896, lon: 72.8656, hub: true },
  { code: "NMI", city: "Navi Mumbai", name: "Navi Mumbai International", country: "IN", lat: 18.99, lon: 73.07 },
  { code: "BLR", city: "Bengaluru", name: "Kempegowda International", country: "IN", lat: 13.1986, lon: 77.7066, hub: true },
  { code: "HYD", city: "Hyderabad", name: "Rajiv Gandhi International", country: "IN", lat: 17.2403, lon: 78.4294, hub: true },
  { code: "MAA", city: "Chennai", name: "Chennai International", country: "IN", lat: 12.9941, lon: 80.1709, hub: true },
  { code: "CCU", city: "Kolkata", name: "Netaji Subhas Chandra Bose International", country: "IN", lat: 22.6547, lon: 88.4467, hub: true },
  { code: "GOI", city: "Goa", name: "Dabolim", country: "IN", lat: 15.3808, lon: 73.8314 },
  { code: "GOX", city: "Goa", name: "Manohar International (Mopa)", country: "IN", lat: 15.744, lon: 73.8607 },
  { code: "COK", city: "Kochi", name: "Cochin International", country: "IN", lat: 10.152, lon: 76.4019 },
  { code: "TRV", city: "Thiruvananthapuram", name: "Trivandrum International", country: "IN", lat: 8.4821, lon: 76.9201 },
  { code: "CCJ", city: "Kozhikode", name: "Calicut International", country: "IN", lat: 11.1368, lon: 75.9553 },
  { code: "CJB", city: "Coimbatore", name: "Coimbatore International", country: "IN", lat: 11.03, lon: 77.0434 },
  { code: "IXE", city: "Mangaluru", name: "Mangalore International", country: "IN", lat: 12.9613, lon: 74.8901 },
  { code: "IXM", city: "Madurai", name: "Madurai", country: "IN", lat: 9.8345, lon: 78.0934 },
  { code: "TRZ", city: "Tiruchirappalli", name: "Tiruchirappalli International", country: "IN", lat: 10.7654, lon: 78.7097 },
  { code: "AMD", city: "Ahmedabad", name: "Sardar Vallabhbhai Patel International", country: "IN", lat: 23.0772, lon: 72.6347 },
  { code: "BDQ", city: "Vadodara", name: "Vadodara", country: "IN", lat: 22.3362, lon: 73.2263 },
  { code: "STV", city: "Surat", name: "Surat International", country: "IN", lat: 21.1141, lon: 72.7418 },
  { code: "PNQ", city: "Pune", name: "Pune", country: "IN", lat: 18.5821, lon: 73.9197 },
  { code: "JAI", city: "Jaipur", name: "Jaipur International", country: "IN", lat: 26.8242, lon: 75.8122 },
  { code: "UDR", city: "Udaipur", name: "Maharana Pratap", country: "IN", lat: 24.6177, lon: 73.8961 },
  { code: "LKO", city: "Lucknow", name: "Chaudhary Charan Singh International", country: "IN", lat: 26.7606, lon: 80.8893 },
  { code: "VNS", city: "Varanasi", name: "Lal Bahadur Shastri International", country: "IN", lat: 25.4524, lon: 82.8593 },
  { code: "PAT", city: "Patna", name: "Jay Prakash Narayan International", country: "IN", lat: 25.5913, lon: 85.088 },
  { code: "IXR", city: "Ranchi", name: "Birsa Munda", country: "IN", lat: 23.3143, lon: 85.3217 },
  { code: "BBI", city: "Bhubaneswar", name: "Biju Patnaik International", country: "IN", lat: 20.2444, lon: 85.8178 },
  { code: "RPR", city: "Raipur", name: "Swami Vivekananda", country: "IN", lat: 21.1804, lon: 81.7388 },
  { code: "NAG", city: "Nagpur", name: "Dr. Babasaheb Ambedkar International", country: "IN", lat: 21.0922, lon: 79.0472 },
  { code: "IDR", city: "Indore", name: "Devi Ahilyabai Holkar", country: "IN", lat: 22.7218, lon: 75.8011 },
  { code: "VTZ", city: "Visakhapatnam", name: "Visakhapatnam", country: "IN", lat: 17.7212, lon: 83.2245 },
  { code: "IXC", city: "Chandigarh", name: "Chandigarh International", country: "IN", lat: 30.6735, lon: 76.7885 },
  { code: "ATQ", city: "Amritsar", name: "Sri Guru Ram Dass Jee International", country: "IN", lat: 31.7096, lon: 74.7973 },
  { code: "SXR", city: "Srinagar", name: "Sheikh ul-Alam International", country: "IN", lat: 33.9871, lon: 74.7743 },
  { code: "DED", city: "Dehradun", name: "Jolly Grant", country: "IN", lat: 30.1897, lon: 78.1803 },
  { code: "IXB", city: "Siliguri", name: "Bagdogra International", country: "IN", lat: 26.6812, lon: 88.3286 },
  { code: "GAU", city: "Guwahati", name: "Lokpriya Gopinath Bordoloi International", country: "IN", lat: 26.1061, lon: 91.5859 },
  { code: "IXZ", city: "Port Blair", name: "Veer Savarkar International", country: "IN", lat: 11.6412, lon: 92.7297 },
  { code: "DXB", city: "Dubai", name: "Dubai International", country: "AE", lat: 25.2532, lon: 55.3657, hub: true },
  { code: "SHJ", city: "Sharjah", name: "Sharjah International", country: "AE", lat: 25.3286, lon: 55.5172 },
  { code: "AUH", city: "Abu Dhabi", name: "Zayed International", country: "AE", lat: 24.433, lon: 54.6511 },
  { code: "DOH", city: "Doha", name: "Hamad International", country: "QA", lat: 25.2731, lon: 51.6081, hub: true },
  { code: "SIN", city: "Singapore", name: "Changi", country: "SG", lat: 1.3644, lon: 103.9915, hub: true },
  { code: "BKK", city: "Bangkok", name: "Suvarnabhumi", country: "TH", lat: 13.69, lon: 100.7501, hub: true },
  { code: "DMK", city: "Bangkok", name: "Don Mueang", country: "TH", lat: 13.9126, lon: 100.6068 },
  { code: "KUL", city: "Kuala Lumpur", name: "Kuala Lumpur International", country: "MY", lat: 2.7456, lon: 101.7072 },
  { code: "CMB", city: "Colombo", name: "Bandaranaike International", country: "LK", lat: 7.1808, lon: 79.8841 },
  { code: "MLE", city: "Malé", name: "Velana International", country: "MV", lat: 4.1918, lon: 73.529 },
  { code: "KTM", city: "Kathmandu", name: "Tribhuvan International", country: "NP", lat: 27.6966, lon: 85.3591 },
  { code: "LHR", city: "London", name: "Heathrow", country: "GB", lat: 51.47, lon: -0.4543 },
  { code: "LGW", city: "London", name: "Gatwick", country: "GB", lat: 51.1537, lon: -0.1821 },
  { code: "JFK", city: "New York", name: "John F. Kennedy International", country: "US", lat: 40.6413, lon: -73.7781 },
  { code: "EWR", city: "New York", name: "Newark Liberty International", country: "US", lat: 40.6895, lon: -74.1745 },
];

const BY_CODE = new Map(AIRPORTS.map((a) => [a.code, a]));

export function getAirport(code: string): Airport | undefined {
  return BY_CODE.get(code.trim().toUpperCase());
}
