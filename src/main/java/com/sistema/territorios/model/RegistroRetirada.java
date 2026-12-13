package com.sistema.territorios.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "registros_retirada")
public class RegistroRetirada {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @ManyToOne
    @JoinColumn(name = "territorio_id", nullable = false)
    private Territorio territorio;

    private LocalDate dataRetirada;
    private LocalDate previsaoRenovacao;
    private LocalDate dataRenovacao;
    private LocalDate entregaObrigatoria;
    private LocalDate dataDevolucao;

    @Transient
    private String alertaStatus;

    public RegistroRetirada() {
    }

    public RegistroRetirada(
            Usuario usuario,
            Territorio territorio,
            LocalDate dataRetirada) {

        this.usuario = usuario;
        this.territorio = territorio;
        this.dataRetirada = dataRetirada;
        this.previsaoRenovacao = dataRetirada.plusMonths(4);
        this.entregaObrigatoria = dataRetirada.plusMonths(8);
    }

    // SITUAÇÃO DO TERRITÓRIO

    public String getAlertaStatus() {

        if (dataDevolucao != null) {
            return "ENTREGUE";
        }

        if (dataRetirada == null) {
            return "DATA DE RETIRADA NÃO DEFINIDA";
        }

        LocalDate hoje = LocalDate.now();

        if (entregaObrigatoria != null
                && !hoje.isBefore(entregaObrigatoria)) {

            return "ENTREGA IMEDIATA (>= 8 meses)";
        }

        if (dataRenovacao != null) {
            return "RENOVADO";
        }

        if (previsaoRenovacao != null
                && !hoje.isBefore(previsaoRenovacao)) {

            return "OPCIONAL: RENOVAR OU ENTREGAR (>= 4 meses)";
        }

        return "DENTRO DO PRAZO";
    }

    // GETTERS E SETTERS

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public Territorio getTerritorio() {
        return territorio;
    }

    public void setTerritorio(Territorio territorio) {
        this.territorio = territorio;
    }

    public LocalDate getDataRetirada() {
        return dataRetirada;
    }

    public void setDataRetirada(LocalDate dataRetirada) {
        this.dataRetirada = dataRetirada;
    }

    public LocalDate getPrevisaoRenovacao() {
        return previsaoRenovacao;
    }

    public void setPrevisaoRenovacao(LocalDate previsaoRenovacao) {
        this.previsaoRenovacao = previsaoRenovacao;
    }

    public LocalDate getDataRenovacao() {
        return dataRenovacao;
    }

    public void setDataRenovacao(LocalDate dataRenovacao) {
        this.dataRenovacao = dataRenovacao;
    }

    public LocalDate getEntregaObrigatoria() {
        return entregaObrigatoria;
    }

    public void setEntregaObrigatoria(LocalDate entregaObrigatoria) {
        this.entregaObrigatoria = entregaObrigatoria;
    }

    public LocalDate getDataDevolucao() {
        return dataDevolucao;
    }

    public void setDataDevolucao(LocalDate dataDevolucao) {
        this.dataDevolucao = dataDevolucao;
    }
}