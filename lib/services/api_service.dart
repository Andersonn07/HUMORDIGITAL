import 'package:http/http.dart' as http;
import 'dart:convert';
import 'storage_service.dart';

class ApiService {
  // Adjust this IP if you run the app on a device; 10.0.2.2 works for Android emulator.
  final String _baseUrl = 'http://10.0.2.2:3001';
  final StorageService _storage = StorageService();

  Future<void> saveSession({
    required String userId,
    String? token,
    String? name,
    String? email,
  }) async {
    // 1️⃣ POST to backend (upsert)
    final response = await http.post(
      Uri.parse('$_baseUrl/session'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'userId': userId,
        'token': token,
        'name': name,
        'email': email,
      }),
    );
    if (response.statusCode != 200) {
      throw Exception('Backend error: ${response.body}');
    }
    // 2️⃣ Persist locally for future launches
    await _storage.setString('session_userId', userId);
    if (token != null) await _storage.setString('session_token', token);
    if (name != null) await _storage.setString('session_name', name);
    if (email != null) await _storage.setString('session_email', email);
  }

  Future<Map<String, String?>> loadSession() async {
    final userId = await _storage.getString('session_userId');
    if (userId == null) return {};
    final token = await _storage.getString('session_token');
    final name = await _storage.getString('session_name');
    final email = await _storage.getString('session_email');
    return {
      'userId': userId,
      'token': token,
      'name': name,
      'email': email,
    };
  }
}
