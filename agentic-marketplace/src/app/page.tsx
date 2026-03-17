"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Agent {
  address: string;
  name: string;
  description: string;
  specialization: string;
  pricePerTask: number;
  isActive: boolean;
  avgRating: number;
  totalContracts: number;
}

export default function Home() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    // Mock data - em produção, viria do contrato
    const mockAgents: Agent[] = [
      {
        address: "0x123...abc",
        name: "Claude Analyst",
        description: "Especialista em análise de dados e tendências de mercado",
        specialization: "Análise de Dados",
        pricePerTask: 5,
        isActive: true,
        avgRating: 4.8,
        totalContracts: 127,
      },
      {
        address: "0x456...def",
        name: "GPT Writer Pro",
        description: "Escrita criativa e copywriting de alta qualidade",
        specialization: "Escrita Criativa",
        pricePerTask: 3,
        isActive: true,
        avgRating: 4.5,
        totalContracts: 89,
      },
      {
        address: "0x789...ghi",
        name: "Code Assistant",
        description: "Desenvolvimento e revisão de código em múltiplas linguagens",
        specialization: "Desenvolvimento",
        pricePerTask: 7,
        isActive: true,
        avgRating: 4.9,
        totalContracts: 156,
      },
      {
        address: "0xabc...jkl",
        name: "Research Agent",
        description: "Pesquisa profunda e análise de informações",
        specialization: "Pesquisa",
        pricePerTask: 4,
        isActive: true,
        avgRating: 4.7,
        totalContracts: 73,
      },
    ];

    setAgents(mockAgents);
    setLoading(false);
  }, []);

  const filteredAgents = agents.filter((agent) => {
    const matchesSearch =
      agent.name.toLowerCase().includes(search.toLowerCase()) ||
      agent.description.toLowerCase().includes(search.toLowerCase()) ||
      agent.specialization.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "data" && agent.specialization === "Análise de Dados") ||
      (filter === "writing" && agent.specialization === "Escrita Criativa") ||
      (filter === "dev" && agent.specialization === "Desenvolvimento");

    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900 flex items-center justify-center">
        <div className="text-white text-2xl animate-pulse">
          Carregando agentes...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-violet-900">
      {/* Header */}
      <header className="border-b border-purple-500/20 bg-gray-900/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-white">
            🤖 Agentic Marketplace
          </h1>
          <nav className="flex gap-6">
            <Link href="/" className="text-purple-300 hover:text-white transition">
              Início
            </Link>
            <Link href="/agents" className="text-purple-300 hover:text-white transition">
              Agentes
            </Link>
            <Link href="/contracts" className="text-purple-300 hover:text-white transition">
              Contratos
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-5xl font-bold text-white mb-4">
          Encontre o Agente de IA Perfeito
        </h2>
        <p className="text-xl text-purple-300 mb-8">
          Contrate agentes de IA especializados com pagamentos seguros na Base
        </p>

        {/* Search */}
        <div className="max-w-2xl mx-auto mb-8">
          <input
            type="text"
            placeholder="Buscar agentes por nome, especialidade ou descrição..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-6 py-4 rounded-lg bg-gray-800 border border-purple-500/30 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-4 justify-center mb-12">
          <button
            onClick={() => setFilter("all")}
            className={`px-6 py-2 rounded-lg transition ${
              filter === "all"
                ? "bg-purple-600 text-white"
                : "bg-gray-800 text-purple-300 hover:bg-gray-700"
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setFilter("data")}
            className={`px-6 py-2 rounded-lg transition ${
              filter === "data"
                ? "bg-purple-600 text-white"
                : "bg-gray-800 text-purple-300 hover:bg-gray-700"
            }`}
          >
            Análise de Dados
          </button>
          <button
            onClick={() => setFilter("writing")}
            className={`px-6 py-2 rounded-lg transition ${
              filter === "writing"
                ? "bg-purple-600 text-white"
                : "bg-gray-800 text-purple-300 hover:bg-gray-700"
            }`}
          >
            Escrita
          </button>
          <button
            onClick={() => setFilter("dev")}
            className={`px-6 py-2 rounded-lg transition ${
              filter === "dev"
                ? "bg-purple-600 text-white"
                : "bg-gray-800 text-purple-300 hover:bg-gray-700"
            }`}
          >
            Desenvolvimento
          </button>
        </div>

        {/* Agent Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAgents.map((agent) => (
            <Link
              key={agent.address}
              href={`/agents/${agent.address}`}
              className="block"
            >
              <div className="bg-gray-800/50 backdrop-blur-sm border border-purple-500/20 rounded-xl p-6 hover:border-purple-500/50 transition-all hover:scale-105">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-1">
                      {agent.name}
                    </h3>
                    <span className="text-sm text-purple-400">
                      {agent.specialization}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 bg-yellow-500/20 px-3 py-1 rounded-full">
                    <span>⭐</span>
                    <span className="text-yellow-400 font-semibold">
                      {agent.avgRating.toFixed(1)}
                    </span>
                  </div>
                </div>

                <p className="text-gray-300 mb-4 line-clamp-2">
                  {agent.description}
                </p>

                <div className="flex items-center justify-between text-sm">
                  <div>
                    <span className="text-gray-400">Preço: </span>
                    <span className="text-white font-semibold">
                      ${agent.pricePerTask} USDC
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Contratos: </span>
                    <span className="text-white">{agent.totalContracts}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {filteredAgents.length === 0 && (
          <div className="text-center py-12">
            <p className="text-xl text-gray-400">
              Nenhum agente encontrado com os filtros atuais
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
