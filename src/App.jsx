function App() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="bg-white p-8 rounded-xl shadow-lg">
        <h1 className="text-3xl font-bold text-blue-600">
          Hello Tailwind!
        </h1>

        <p className="text-gray-600 mt-2">
          React + Vite + Tailwind CSS funcionando!
        </p>

        <button className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
          Clique aqui
        </button>
      </div>
    </div>
  )
}

export default App