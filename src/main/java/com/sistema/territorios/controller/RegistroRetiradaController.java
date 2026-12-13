package com.sistema.territorios.controller;

import com.sistema.territorios.model.RegistroRetirada;
import com.sistema.territorios.model.Territorio;
import com.sistema.territorios.model.Usuario;
import com.sistema.territorios.repository.RegistroRetiradaRepository;
import com.sistema.territorios.repository.TerritorioRepository;
import com.sistema.territorios.repository.UsuarioRepository;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/retiradas")
public class RegistroRetiradaController {

    private final RegistroRetiradaRepository retiradaRepository;
    private final UsuarioRepository usuarioRepository;
    private final TerritorioRepository territorioRepository;

    public RegistroRetiradaController(
            RegistroRetiradaRepository retiradaRepository,
            UsuarioRepository usuarioRepository,
            TerritorioRepository territorioRepository) {

        this.retiradaRepository = retiradaRepository;
        this.usuarioRepository = usuarioRepository;
        this.territorioRepository = territorioRepository;
    }

    // REGISTRAR RETIRADA

    @PostMapping
    @Transactional
    public RegistroRetirada levantarTerritorio(
            @RequestParam Long usuarioId,
            @RequestParam Long territorioId,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataRetirada) {

        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RuntimeException(
                        "Usuário não encontrado"));

        Territorio territorio = territorioRepository.findById(territorioId)
                .orElseThrow(() -> new RuntimeException(
                        "Território não encontrado"));

        if (territorio.isOcupado()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Território já está em uso.");
        }

        LocalDate dataFinal = dataRetirada != null
                ? dataRetirada
                : LocalDate.now();

        if (dataFinal.isAfter(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "A data de retirada não pode ser futura.");
        }

        territorio.setOcupado(true);
        territorioRepository.save(territorio);

        RegistroRetirada retirada = new RegistroRetirada(
                usuario,
                territorio,
                dataFinal);

        return retiradaRepository.save(retirada);
    }

    // RENOVAR TERRITÓRIO

    @PutMapping("/{id}/renovar")
    @Transactional
    public RegistroRetirada renovar(@PathVariable Long id) {

        RegistroRetirada retirada = retiradaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Registro não encontrado"));

        LocalDate hoje = LocalDate.now();

        if (retirada.getDataDevolucao() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este território já foi devolvido.");
        }

        if (retirada.getEntregaObrigatoria() != null
                && !hoje.isBefore(retirada.getEntregaObrigatoria())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "O território atingiu o prazo de entrega obrigatória.");
        }

        if (retirada.getDataRetirada() == null
                || hoje.isBefore(retirada.getDataRetirada())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Data de retirada inválida.");
        }

        // Atualiza somente a data efetiva da renovação.
        // A retirada e a entrega obrigatória permanecem intactas.

        retirada.setDataRenovacao(hoje);

        return retiradaRepository.save(retirada);
    }

    // DEVOLVER TERRITÓRIO

    @PutMapping("/{id}/devolver")
    @Transactional
    public RegistroRetirada devolver(@PathVariable Long id) {

        RegistroRetirada retirada = retiradaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Registro não encontrado"));

        if (retirada.getDataDevolucao() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este território já foi devolvido.");
        }

        retirada.setDataDevolucao(LocalDate.now());

        Territorio territorio = retirada.getTerritorio();

        territorio.setOcupado(false);
        territorioRepository.save(territorio);

        return retiradaRepository.save(retirada);
    }

    // EDITAR REGISTRO

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<RegistroRetirada> editarRegistro(
            @PathVariable Long id,
            @RequestParam Long usuarioId,
            @RequestParam Long territorioId,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataRetirada,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataRenovacao,

            @RequestParam(defaultValue = "false")
            boolean limparRenovacao) {

        RegistroRetirada registro = retiradaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "Registro de retirada não encontrado"));

        if (registro.getDataDevolucao() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este registro já foi concluído.");
        }

        Usuario novoUsuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new RuntimeException(
                        "Usuário não encontrado"));

        Territorio novoTerritorio = territorioRepository.findById(territorioId)
                .orElseThrow(() -> new RuntimeException(
                        "Território não encontrado"));

        LocalDate retiradaFinal = dataRetirada != null
                ? dataRetirada
                : registro.getDataRetirada();

        LocalDate renovacaoFinal = limparRenovacao
                ? null
                : dataRenovacao != null
                        ? dataRenovacao
                        : registro.getDataRenovacao();

        LocalDate hoje = LocalDate.now();

        // VALIDAR DATA DE RETIRADA

        if (retiradaFinal == null || retiradaFinal.isAfter(hoje)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Data de retirada inválida.");
        }

        // VALIDAR DATA DE RENOVAÇÃO

        if (renovacaoFinal != null
                && (renovacaoFinal.isBefore(retiradaFinal)
                || renovacaoFinal.isAfter(hoje)
                || !renovacaoFinal.isBefore(retiradaFinal.plusMonths(8)))) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Data de renovação inválida.");
        }

        // ALTERAR TERRITÓRIO, SE NECESSÁRIO

        if (!registro.getTerritorio().getId()
                .equals(novoTerritorio.getId())) {

            if (novoTerritorio.isOcupado()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "O território selecionado já está em uso.");
            }

            Territorio territorioAntigo = registro.getTerritorio();

            territorioAntigo.setOcupado(false);
            territorioRepository.save(territorioAntigo);

            novoTerritorio.setOcupado(true);
            territorioRepository.save(novoTerritorio);

            registro.setTerritorio(novoTerritorio);
        }

        // ATUALIZAR PUBLICADOR

        registro.setUsuario(novoUsuario);

        // Recalcular os prazos somente quando a data
        // original de retirada for corrigida manualmente.

        if (!retiradaFinal.equals(registro.getDataRetirada())) {

            registro.setDataRetirada(retiradaFinal);

            registro.setPrevisaoRenovacao(
                    retiradaFinal.plusMonths(4));

            registro.setEntregaObrigatoria(
                    retiradaFinal.plusMonths(8));
        }

        // ATUALIZAR DATA EFETIVA DE RENOVAÇÃO

        registro.setDataRenovacao(renovacaoFinal);

        RegistroRetirada atualizado =
                retiradaRepository.save(registro);

        return ResponseEntity.ok(atualizado);
    }

    // BUSCAR REGISTROS

    @GetMapping("/busca")
    public List<RegistroRetirada> buscar(
            @RequestParam(required = false) String nome,
            @RequestParam(required = false) Long territorioId,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataRetirada) {

        return retiradaRepository.buscarComFiltros(
                nome,
                territorioId,
                dataRetirada);
    }
}