import 'package:serverpod/serverpod.dart';

class HealthRoute extends WidgetRoute {
  @override
  Future<WebWidget> build(Session session, Request request) async {
    return JsonWidget(object: {'status': 'ok'});
  }
}
