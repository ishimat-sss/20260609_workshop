from flask import Flask, render_template
import os


def create_app(test_config=None):
	app = Flask(__name__, instance_relative_config=True, template_folder='templates', static_folder='static')
	if test_config:
		app.config.update(test_config)

	try:
		os.makedirs(app.instance_path, exist_ok=True)
	except OSError:
		pass

	@app.route('/')
	def index():
		return render_template('index.html')

	return app


if __name__ == '__main__':
	app = create_app()
	app.run(debug=True)
