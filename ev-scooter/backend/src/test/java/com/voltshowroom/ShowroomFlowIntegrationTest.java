package com.voltshowroom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:volt-showroom-test;DB_CLOSE_DELAY=-1",
        "app.admin.username=operator",
        "app.admin.password=test-password-strong"
})
@AutoConfigureMockMvc
class ShowroomFlowIntegrationTest {
    @Autowired private MockMvc mvc;
    @Autowired private ObjectMapper mapper;

    @Test
    void guestAndRegisteredBookingsRespectStockAndAdminApproval() throws Exception {
        JsonNode branch = mapper.readTree(mvc.perform(get("/api/branches"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).get(0);
        long branchId = branch.get("id").asLong();

        JsonNode catalogBefore = catalog(branchId);
        long modelId = catalogBefore.get(0).get("id").asLong();
        assertEquals(34, catalogBefore.get(0).get("availableCount").asInt());

        JsonNode guestBooking = createBooking(modelId, branchId, "Guest Rider", "guest@example.test");
        assertEquals("PENDING", guestBooking.get("status").asText());
        assertEquals(33, catalog(branchId).get(0).get("availableCount").asInt());

        JsonNode admin = mapper.readTree(mvc.perform(post("/api/admin/session")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"operator","password":"test-password-strong"}
                                """))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        String adminToken = admin.get("token").asText();
        JsonNode dashboard = mapper.readTree(mvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertEquals(102, dashboard.get("scooters").size());
        long bookingId = dashboard.get("bookings").get(0).get("id").asLong();
        JsonNode approved = mapper.readTree(mvc.perform(patch("/api/admin/bookings/{id}", bookingId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"APPROVED"}
                                """))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertEquals("APPROVED", approved.get("status").asText());
        assertNotNull(approved.get("chassisNumber").asText());

        JsonNode customer = mapper.readTree(mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Account Rider","email":"rider@example.test","phone":"9876543210","password":"long-enough-password"}
                                """))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        String customerToken = customer.get("token").asText();
        JsonNode accountBooking = createBooking(modelId, branchId, "Account Rider", "rider@example.test", customerToken);
        JsonNode myBookings = mapper.readTree(mvc.perform(get("/api/bookings/mine")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        assertEquals(accountBooking.get("referenceCode").asText(), myBookings.get(0).get("referenceCode").asText());

        mvc.perform(post("/api/bookings/{reference}/cancel", accountBooking.get("referenceCode").asText())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk());
        assertEquals(33, catalog(branchId).get(0).get("availableCount").asInt());

        JsonNode addedScooter = mapper.readTree(mvc.perform(post("/api/admin/scooters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"modelId":%d,"branchId":%d,"chassisNumber":"VH-TEST-EXTRA-0001"}
                                """.formatted(modelId, branchId)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        assertEquals("AVAILABLE", addedScooter.get("status").asText());
        assertEquals(34, catalog(branchId).get(0).get("availableCount").asInt());

        mvc.perform(post("/api/admin/models")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Aero Plus","description":"An extended range demo scooter.","rangeKm":170,"topSpeedKph":92,"batteryKwh":4.2,"price":164900,"imageTone":"blue"}
                                """))
                .andExpect(status().isCreated());

        mvc.perform(post("/api/admin/branches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Volt House · Kollam","city":"Kollam"}
                                """))
                .andExpect(status().isCreated());
        assertEquals(2, mapper.readTree(mvc.perform(get("/api/branches"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).size());
        mvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());
    }

    private JsonNode catalog(long branchId) throws Exception {
        MvcResult result = mvc.perform(get("/api/catalog").param("branchId", String.valueOf(branchId)))
                .andExpect(status().isOk()).andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }

    private JsonNode createBooking(long modelId, long branchId, String name, String email) throws Exception {
        return createBooking(modelId, branchId, name, email, null);
    }

    private JsonNode createBooking(long modelId, long branchId, String name, String email, String token) throws Exception {
        String request = """
                {"modelId":%d,"branchId":%d,"fullName":"%s","email":"%s","phone":"9876543210","note":""}
                """.formatted(modelId, branchId, name, email);
        var builder = post("/api/bookings").contentType(MediaType.APPLICATION_JSON).content(request);
        if (token != null) builder.header("Authorization", "Bearer " + token);
        MvcResult result = mvc.perform(builder)
                .andExpect(status().isCreated()).andReturn();
        return mapper.readTree(result.getResponse().getContentAsString());
    }
}
