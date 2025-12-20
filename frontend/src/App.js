import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import TaxDashboard from "@/components/TaxDashboard";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<TaxDashboard />} />
          <Route path="/dashboard" element={<TaxDashboard />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
