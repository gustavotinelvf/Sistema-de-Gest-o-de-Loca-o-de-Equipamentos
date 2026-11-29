import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { QuantidadeUnidadesPorCategoria } from "../utils/indicadoresEstoque";
import { GraficoTreemapEstoque } from "./GraficoTreemapEstoque";

interface NoTreemapMock {
  name: string;
  quantidade?: number;
  fill?: string;
  children?: NoTreemapMock[];
}

interface PropsTreemapMock {
  data: readonly NoTreemapMock[];
  onClick?: (node: { name: string }) => void;
}

vi.mock("recharts", async () => {
  const React = await import("react");

  return {
    ResponsiveContainer: ({ children }: { children?: ReactNode }) =>
      React.createElement("div", null, children),
    Treemap: ({ data, onClick }: PropsTreemapMock) =>
      React.createElement(
        "div",
        null,
        ...data.map((node) =>
          React.createElement(
            "button",
            {
              key: node.name,
              type: "button",
              onClick: () => onClick?.({ name: node.name }),
            },
            node.name,
          ),
        ),
      ),
    Tooltip: () => null,
  };
});

const categorias: QuantidadeUnidadesPorCategoria[] = [
  {
    categoria: "Energia",
    total: 5,
    DISPONIVEL: 3,
    LOCADA: 1,
    EM_VISTORIA: 1,
    EM_MANUTENCAO: 0,
    INDISPONIVEL: 0,
  },
  {
    categoria: "Acesso",
    total: 2,
    DISPONIVEL: 1,
    LOCADA: 1,
    EM_VISTORIA: 0,
    EM_MANUTENCAO: 0,
    INDISPONIVEL: 0,
  },
];

describe("GraficoTreemapEstoque", () => {
  it("abre uma categoria e permite voltar à visão geral", () => {
    render(
      <GraficoTreemapEstoque
        categorias={categorias}
        carregando={false}
        erro={null}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Energia" }));

    expect(
      screen.getByRole("heading", { name: "Status em Energia" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Voltar para categorias" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Disponíveis" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Voltar para categorias" }),
    );

    expect(
      screen.getByRole("heading", { name: "Concentração por categoria" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Acesso" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Voltar para categorias" }),
    ).not.toBeInTheDocument();
  });
});
