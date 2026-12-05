import 'package:flutter/foundation.dart';
import '../models/models.dart';
import '../services/api_service.dart';

class AppState extends ChangeNotifier {
  final ApiService api = ApiService();

  UserProfile? user;
  List<JobItem> jobs = [];
  List<FreelanceServiceItem> services = [];
  List<FreelanceProjectItem> projects = [];
  List<PartnerItem> partners = [];
  List<SupporterItem> supporters = [];
  int totalPledged = 0;
  Map<String, dynamic> dashboard = {};
  bool loading = false;
  String? errorMessage;

  Future<void> loadAll({String workMode = 'all', String query = ''}) async {
    loading = true;
    errorMessage = null;
    notifyListeners();
    try {
      final qParams = <String, String>{};
      if (workMode != 'all') qParams['workMode'] = workMode;
      if (query.trim().isNotEmpty) qParams['q'] = query.trim();

      final results = await Future.wait([
        api.get('/jobs', query: qParams),
        api.get('/freelance/services'),
        api.get('/freelance/projects'),
        api.get('/partners'),
        api.get('/sponsors'),
      ]);

      jobs = ((results[0]['jobs'] as List?) ?? []).map((e) => JobItem.fromJson(e)).toList();
      services = ((results[1]['services'] as List?) ?? []).map((e) => FreelanceServiceItem.fromJson(e)).toList();
      projects = ((results[2]['projects'] as List?) ?? []).map((e) => FreelanceProjectItem.fromJson(e)).toList();
      partners = ((results[3]['partners'] as List?) ?? []).map((e) => PartnerItem.fromJson(e)).toList();
      supporters = ((results[4]['supporters'] as List?) ?? []).map((e) => SupporterItem.fromJson(e)).toList();
      totalPledged = (results[4]['totalPledged'] as num?)?.toInt() ?? 0;

      if (user != null) {
        dashboard = await api.get('/dashboard');
      }
    } catch (e) {
      errorMessage = e.toString().replaceFirst('Exception: ', '');
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> switchDemoRole(String role) async {
    final res = await api.post('/auth/demo-switch', {'role': role});
    api.token = res['token'] as String?;
    user = UserProfile.fromJson(res['user'] as Map<String, dynamic>);
    await loadAll();
  }

  Future<void> login(String email, String password) async {
    final res = await api.post('/auth/login', {'email': email, 'password': password});
    api.token = res['token'] as String?;
    user = UserProfile.fromJson(res['user'] as Map<String, dynamic>);
    await loadAll();
  }

  void logout() {
    api.token = null;
    user = null;
    dashboard = {};
    notifyListeners();
  }
}
