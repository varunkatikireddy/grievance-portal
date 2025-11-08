import './App.css';
import { Link, Route, Routes } from 'react-router-dom';
import SubmitGrievance from './pages/SubmitGrievance';

export default function App() {
  return (
    <div>
      {/* Simple Navbar for navigation */}
      <nav className="bg-pink-500 text-white px-6 py-3 flex justify-between items-center">
        <h1 className="font-bold text-lg">Grievance Portal 💌</h1>
        <div className="space-x-4 text-sm">
          <Link to="/" className="hover:underline" >Home</Link>
          <Link to="/submit" className="hover:underline" >Submit</Link>
        </div>
      </nav>

      <Routes>
        {/* Default Homepage */}
        <Route path='/' element ={
            <div className="flex flex-col items-center justify-center py-20 text-center">
            <h2 className="text-3xl font-semibold text-gray-800 mb-2">Welcome to the Grievance Portal 💬</h2>
            <p className="text-gray-600 mb-6">Kya hogaya babu, Kyu ghussa hogay tu...</p>
            <Link to="/submit" className="bg-pink-500 text-white px-5 py-2 rounded-md shadow hover:bg-pink-600">
              Submit a Grievance
            </Link>
          </div>
        }/>

        {/* SubmitGrievance page */}
        <Route path='/submit' element={<SubmitGrievance />}/>
      </Routes>
    </div>
  );
}
