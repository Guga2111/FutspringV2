package com.futspring.backend.domain.pelada;

import com.futspring.backend.domain.pelada.member.PeladaMemberService;
import com.futspring.backend.domain.chat.ChatService;
import com.futspring.backend.domain.chat.dto.MessageDTO;
import com.futspring.backend.domain.pelada.dto.BulkRemovePlayersRequestDTO;
import com.futspring.backend.domain.pelada.dto.BulkSetAdminRequestDTO;
import com.futspring.backend.domain.pelada.dto.BulkSetMensalistaRequestDTO;
import com.futspring.backend.domain.pelada.dto.BulkSetStarsRequestDTO;
import com.futspring.backend.domain.pelada.dto.CreatePeladaRequestDTO;
import com.futspring.backend.domain.pelada.dto.PeladaDetailResponseDTO;
import com.futspring.backend.domain.pelada.dto.PeladaFirstSeasonDTO;
import com.futspring.backend.domain.pelada.dto.PeladaMemberDTO;
import com.futspring.backend.domain.pelada.dto.PeladaResponseDTO;
import com.futspring.backend.domain.pelada.dto.PeladaSeasonRenewalDTO;
import com.futspring.backend.domain.pelada.dto.PeladaSeasonCatalogDTO;
import com.futspring.backend.domain.pelada.dto.PeladaSeasonSummaryDTO;
import com.futspring.backend.domain.pelada.dto.SetAdminRequestDTO;
import com.futspring.backend.domain.pelada.dto.SetMensalistaRequestDTO;
import com.futspring.backend.domain.pelada.dto.TransferCreatorRequestDTO;
import com.futspring.backend.domain.pelada.dto.UpdateFirstSeasonRequestDTO;
import com.futspring.backend.domain.pelada.dto.UpdatePeladaRequestDTO;
import com.futspring.backend.domain.pelada.dto.UpdateSeasonRenewalRequestDTO;
import com.futspring.backend.domain.pelada.dto.InterseasonPolicyDTO;
import com.futspring.backend.domain.pelada.dto.AwardSettingsDTO;
import com.futspring.backend.domain.pelada.dto.LancesEditionPageDTO;
import com.futspring.backend.domain.pelada.dto.LancesSettingsDTO;
import com.futspring.backend.domain.pelada.dto.LancesAppearanceRequest;
import com.futspring.backend.domain.pelada.dto.LancesHighlightPhotoRequest;
import com.futspring.backend.domain.pelada.dto.UpdatePlayerStarsRequestDTO;
import com.futspring.backend.domain.stats.AttendanceService;
import com.futspring.backend.domain.stats.AwardsService;
import com.futspring.backend.domain.stats.RankingService;
import com.futspring.backend.domain.stats.SeasonSummaryService;
import com.futspring.backend.domain.stats.dto.PeladaAttendanceDTO;
import com.futspring.backend.domain.stats.dto.PeladaAwardsDTO;
import com.futspring.backend.domain.stats.dto.PlayerPeladaHistoryDTO;
import com.futspring.backend.domain.stats.dto.PlayerPeladaStatsDTO;
import com.futspring.backend.domain.stats.dto.RankingDTO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/peladas")
@RequiredArgsConstructor
public class PeladaController {

    private final PeladaService peladaService;
    private final PeladaSeasonRenewalService seasonRenewalService;
    private final PeladaMemberService peladaMemberService;
    private final RankingService rankingService;
    private final ChatService chatService;
    private final AwardsService awardsService;
    private final AttendanceService attendanceService;
    private final PeladaSeasonCatalog seasonCatalog;
    private final SeasonSummaryService seasonSummaries;
    private final LancesPublicationService lancesPublication;

    @PostMapping
    public ResponseEntity<PeladaResponseDTO> createPelada(
            @Valid @RequestBody CreatePeladaRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(peladaService.createPelada(request, email));
    }

    @GetMapping("/my")
    public ResponseEntity<List<PeladaResponseDTO>> getMyPeladas(@AuthenticationPrincipal String email) {
        return ResponseEntity.ok(peladaService.getMyPeladas(email));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PeladaDetailResponseDTO> getPeladaDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaService.getPeladaDetail(id, email));
    }

    @PutMapping("/{id}/first-season")
    public ResponseEntity<PeladaFirstSeasonDTO> updateFirstSeason(
            @PathVariable Long id,
            @Valid @RequestBody UpdateFirstSeasonRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaService.updateFirstSeason(id, request, email));
    }

    @PutMapping("/{id}/award-settings")
    public ResponseEntity<AwardSettingsDTO> updateAwardSettings(
            @PathVariable Long id, @Valid @RequestBody AwardSettingsDTO request,
            @AuthenticationPrincipal String email) {
        return ResponseEntity.ok(peladaService.updateAwardSettings(id, request, email));
    }

    @PutMapping("/{id}/interseason-policy")
    public ResponseEntity<InterseasonPolicyDTO> updateInterseasonPolicy(
            @PathVariable Long id, @Valid @RequestBody InterseasonPolicyDTO request,
            @AuthenticationPrincipal String email) {
        return ResponseEntity.ok(peladaService.updateInterseasonPolicy(id, request, email));
    }

    @PutMapping("/{id}/season-renewal")
    public ResponseEntity<PeladaSeasonRenewalDTO> updateSeasonRenewal(
            @PathVariable Long id,
            @Valid @RequestBody UpdateSeasonRenewalRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        PeladaSeasonRenewalDTO upcoming = seasonRenewalService.updateRenewal(id, request, email);
        return upcoming == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(upcoming);
    }

    @DeleteMapping("/{id}/players/{userId}")
    public ResponseEntity<Void> removePlayer(
            @PathVariable Long id,
            @PathVariable Long userId,
            @AuthenticationPrincipal String email
    ) {
        peladaMemberService.removePlayer(id, userId, email);
        return ResponseEntity.ok().build();
    }

    // Bulk member actions: atomic, every target must be a member of this pelada
    @PutMapping("/{id}/players/admin")
    public ResponseEntity<List<PeladaMemberDTO>> setAdmins(
            @PathVariable Long id,
            @Valid @RequestBody BulkSetAdminRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaMemberService.setAdmins(id, request.userIds(), request.isAdmin(), email));
    }

    @PutMapping("/{id}/players/mensalista")
    public ResponseEntity<List<PeladaMemberDTO>> setMensalistas(
            @PathVariable Long id,
            @Valid @RequestBody BulkSetMensalistaRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaMemberService.setMensalistas(id, request.userIds(), request.isMensalista(), email));
    }

    @PutMapping("/{id}/players/stars")
    public ResponseEntity<List<PeladaMemberDTO>> setPlayersStars(
            @PathVariable Long id,
            @Valid @RequestBody BulkSetStarsRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaMemberService.setPlayersStars(id, request.userIds(), request.stars(), email));
    }

    // POST instead of DELETE with a body, which proxies and axios handle poorly
    @PostMapping("/{id}/players/remove")
    public ResponseEntity<Void> removePlayers(
            @PathVariable Long id,
            @Valid @RequestBody BulkRemovePlayersRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        peladaMemberService.removePlayers(id, request.userIds(), email);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/players/{userId}/admin")
    public ResponseEntity<Void> setAdmin(
            @PathVariable Long id,
            @PathVariable Long userId,
            @Valid @RequestBody SetAdminRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        peladaMemberService.setAdmin(id, userId, request.isAdmin(), email);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/players/{userId}/mensalista")
    public ResponseEntity<PeladaMemberDTO> setMensalista(
            @PathVariable Long id,
            @PathVariable Long userId,
            @Valid @RequestBody SetMensalistaRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaMemberService.setMensalista(id, userId, request.isMensalista(), email));
    }

    @PutMapping("/{id}/players/{userId}/stars")
    public ResponseEntity<PeladaMemberDTO> setPlayerStars(
            @PathVariable Long id,
            @PathVariable Long userId,
            @Valid @RequestBody UpdatePlayerStarsRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaMemberService.setPlayerStars(id, userId, request.stars(), email));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PeladaResponseDTO> updatePelada(
            @PathVariable Long id,
            @Valid @RequestBody UpdatePeladaRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaService.updatePelada(id, request, email));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePelada(
            @PathVariable Long id,
            @AuthenticationPrincipal String email
    ) {
        peladaService.deletePelada(id, email);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/creator")
    public ResponseEntity<PeladaResponseDTO> transferCreator(
            @PathVariable Long id,
            @Valid @RequestBody TransferCreatorRequestDTO request,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaMemberService.transferCreator(id, request.userId(), email));
    }

    @GetMapping("/{id}/seasons")
    public ResponseEntity<PeladaSeasonCatalogDTO> getSeasons(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(seasonCatalog.list(id, page, email));
    }

    @GetMapping("/{id}/lances")
    public LancesEditionPageDTO getLancesEditions(@PathVariable long id,
            @RequestParam(defaultValue = "0") int page, @AuthenticationPrincipal String email) {
        return lancesPublication.list(id, page, email);
    }

    @GetMapping("/{id}/lances/settings")
    public LancesSettingsDTO getLancesSettings(@PathVariable long id, @AuthenticationPrincipal String email) {
        return lancesPublication.getSettings(id, email);
    }

    @PutMapping("/{id}/lances/settings")
    public LancesSettingsDTO updateLancesSettings(@PathVariable long id,
            @Valid @RequestBody LancesSettingsDTO request, @AuthenticationPrincipal String email) {
        return lancesPublication.updateSettings(id, request, email);
    }

    @PostMapping("/{id}/seasons/{seasonId}/publish")
    public LancesEditionPageDTO.Edition publishLancesEdition(@PathVariable long id, @PathVariable long seasonId,
            @AuthenticationPrincipal String email) {
        return lancesPublication.publish(id, seasonId, email);
    }

    @PutMapping(value = "/{id}/seasons/{seasonId}/appearance", consumes = "multipart/form-data")
    public LancesEditionPageDTO.Edition customizeLancesEdition(@PathVariable long id, @PathVariable long seasonId,
            @Valid @RequestPart("appearance") LancesAppearanceRequest request,
            @RequestPart(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal String email) {
        return lancesPublication.customize(id, seasonId, request, file, email);
    }

    @PutMapping("/{id}/seasons/{seasonId}/highlight-photo")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void selectLancesHighlightPhoto(@PathVariable long id, @PathVariable long seasonId,
            @Valid @RequestBody LancesHighlightPhotoRequest request, @AuthenticationPrincipal String email) {
        lancesPublication.selectHighlightPhoto(id, seasonId, request, email);
    }

    @GetMapping("/{id}/seasons/{seasonId}/summary")
    public ResponseEntity<PeladaSeasonSummaryDTO> getSeasonSummary(
            @PathVariable Long id,
            @PathVariable long seasonId,
            @AuthenticationPrincipal String email
    ) {
        var summary = seasonSummaries.getSummary(id, seasonId, email);
        return summary == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(summary);
    }

    @GetMapping("/{id}/ranking")
    public ResponseEntity<List<RankingDTO>> getRanking(
            @PathVariable Long id,
            @RequestParam(required = false) Long seasonId,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(rankingService.getRanking(id, seasonId, email));
    }

    @GetMapping("/{id}/members/{userId}/stats")
    public ResponseEntity<PlayerPeladaStatsDTO> getPlayerPeladaStats(
            @PathVariable Long id,
            @PathVariable Long userId,
            @RequestParam(required = false) Long seasonId,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(rankingService.getPlayerPeladaStats(id, userId, seasonId, email));
    }

    @GetMapping("/{id}/members/{userId}/history")
    public ResponseEntity<PlayerPeladaHistoryDTO> getPlayerPeladaHistory(
            @PathVariable Long id,
            @PathVariable Long userId,
            @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) Long seasonId,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(rankingService.getPlayerPeladaHistory(id, userId, limit, seasonId, email));
    }

    @GetMapping("/{id}/attendance")
    public ResponseEntity<PeladaAttendanceDTO> getAttendanceRanking(
            @PathVariable Long id,
            @RequestParam(required = false) Long seasonId,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(attendanceService.getAttendanceRanking(id, seasonId, email));
    }

    @GetMapping("/{id}/awards")
    public ResponseEntity<PeladaAwardsDTO> getAwards(
            @PathVariable Long id,
            @RequestParam(required = false) Long seasonId,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(awardsService.getAwards(id, seasonId, email));
    }

    @GetMapping("/{id}/messages")
    public ResponseEntity<List<MessageDTO>> getMessages(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(chatService.getHistory(id, email, page, size));
    }

    @PostMapping("/{id}/image")
    public ResponseEntity<PeladaResponseDTO> uploadImage(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaService.uploadPeladaImage(id, file, email));
    }

    @DeleteMapping("/{id}/image")
    public ResponseEntity<PeladaResponseDTO> removeImage(
            @PathVariable Long id,
            @AuthenticationPrincipal String email
    ) {
        return ResponseEntity.ok(peladaService.removePeladaImage(id, email));
    }
}
